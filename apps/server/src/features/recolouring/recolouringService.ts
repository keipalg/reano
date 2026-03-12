import { createStorage, type IStorageProvider } from "@reano/storage";
import { toFile } from "openai";
import sharp from "sharp";
import {
    RECOLOURING_TEMP_DIR,
    SIGNED_URL_EXPIRY_SECONDS,
} from "../../constants/fileConstants.js";
import {
    COLOR_SUGGESTION_COUNT,
    OPENAI_OUTPUT_SIZE,
    SEGMENTATION_LABELS,
} from "../../constants/recolouringConstants.js";
import {
    openai,
    OPENAI_IMAGE_EDIT_MODEL,
    OPENAI_VISION_MODEL,
} from "../../util/openai.js";
import { replicate, SEGFORMER_MODEL } from "../../util/replicate.js";
import { RecolouringError } from "./recolouringError.js";

export type MaskResult = {
    mask: string;
    label: string;
    score: number;
};

/**
 * Service for recolouring-related operations.
 */
export class RecolouringService {
    private storage: IStorageProvider;

    /**
     * Initialize the storage provider using S3 environment variables.
     * @throws {Error} If S3_BUCKET or S3_REGION environment variables are not set.
     */
    constructor() {
        const bucket = process.env.S3_BUCKET;
        const region = process.env.S3_REGION;
        if (!bucket || !region) {
            throw new Error("S3 bucket or region not set");
        }
        this.storage = createStorage(bucket, region);
    }

    /**
     * Run semantic segmentation on an image URI using Replicate SegFormer.
     * @param imageUri - A base64 data URI or a publicly accessible URL.
     * @returns Array of mask results with label and score.
     */
    private async runSegmentation(
        imageUri: string,
    ): Promise<Array<MaskResult>> {
        console.log(
            "[RecolouringService] Generating mask with Replicate API...",
        );
        try {
            const segStart = Date.now();
            const output = (await replicate.run(SEGFORMER_MODEL, {
                input: { image: imageUri },
            })) as Array<MaskResult>;
            console.log(
                `[RecolouringService] Segmentation completed in ${((Date.now() - segStart) / 1000).toFixed(2)}s`,
            );
            return output;
        } catch (error: unknown) {
            console.error(
                "Error when generating mask with Replicate API:",
                error,
            );
            throw new RecolouringError(
                "Failed to generate masks with Replicate API",
            );
        }
    }

    /**
     * Generate wall and floor masks from a file or image URI using Replicate segmentation.
     * Accepts a File (converted to data URI), a base64 data URI, or an S3/public URL.
     * @param image - A File, base64 data URI, or URL.
     * @returns An object containing wall and floor mask URLs (or null if not found).
     */
    async generateMasks(
        image: File | string,
    ): Promise<{ wall: string | null; floor: string | null }> {
        let imageUri: string;
        if (image instanceof File) {
            const buffer = await image.arrayBuffer();
            const base64 = Buffer.from(buffer).toString("base64");
            const mimeType = image.type || "image/jpeg";
            imageUri = `data:${mimeType};base64,${base64}`;
        } else {
            imageUri = image;
        }

        console.log(
            "[RecolouringService]Processing image for mask generation...",
        );
        const segments = await this.runSegmentation(imageUri);

        const wall =
            segments.find((s) => s.label === SEGMENTATION_LABELS.WALL)?.mask ??
            null;
        const floor =
            segments.find((s) => s.label === SEGMENTATION_LABELS.FLOOR)?.mask ??
            null;

        if (!wall && !floor) {
            throw new RecolouringError(
                "Unable to find wall or floor segments in the image. Please ensure the image clearly shows walls and floors.",
            );
        }

        console.log(
            "[RecolouringService] Successfully generated masks. Wall found:",
            !!wall,
            "Floor found:",
            !!floor,
        );
        return { wall, floor };
    }

    /**
     * Pad an image into a square canvas (letterbox) centred on a white background.
     * Returns the square PNG buffer plus the offsets needed to crop the result back.
     * @param buffer - The original image buffer.
     * @returns An object containing the square buffer, its size, offsets, and original dimensions.
     */
    private async letterboxToSquare(buffer: Buffer): Promise<{
        squareBuffer: Buffer;
        squareSize: number;
        offsetX: number;
        offsetY: number;
        originalWidth: number;
        originalHeight: number;
    }> {
        const { width, height } = await sharp(buffer).metadata();
        if (!width || !height) {
            throw new RecolouringError("Failed to read image dimensions");
        }

        const squareSize = Math.max(width, height);
        const offsetX = Math.round((squareSize - width) / 2);
        const offsetY = Math.round((squareSize - height) / 2);

        const squareBuffer = await sharp({
            create: {
                width: squareSize,
                height: squareSize,
                channels: 3,
                background: { r: 255, g: 255, b: 255 },
            },
        })
            .composite([{ input: buffer, left: offsetX, top: offsetY }])
            .jpeg({ quality: 90 })
            .toBuffer();

        return {
            squareBuffer,
            squareSize,
            offsetX,
            offsetY,
            originalWidth: width,
            originalHeight: height,
        };
    }

    /**
     * Crop a 1024×1024 OpenAI result back to the original aspect ratio by reversing
     * the letterbox offsets.
     * @param resultBuffer - The buffer returned by OpenAI (1024×1024).
     * @param squareSize - The size of the square canvas that was sent to OpenAI.
     * @param offsetX - The horizontal offset of the original image within the square.
     * @param offsetY - The vertical offset of the original image within the square.
     * @param originalWidth - The width of the original image.
     * @param originalHeight - The height of the original image.
     * @returns A buffer containing the cropped image matching the original dimensions.
     */
    private cropFromSquare(
        resultBuffer: Buffer,
        squareSize: number,
        offsetX: number,
        offsetY: number,
        originalWidth: number,
        originalHeight: number,
    ): Promise<Buffer> {
        const scale = OPENAI_OUTPUT_SIZE / squareSize;

        return sharp(resultBuffer)
            .extract({
                left: Math.round(offsetX * scale),
                top: Math.round(offsetY * scale),
                width: Math.round(originalWidth * scale),
                height: Math.round(originalHeight * scale),
            })
            .jpeg({ quality: 90 })
            .toBuffer();
    }

    /**
     * Enhance the image by recolouring the specified area (wall or floor) to the given
     * color using OpenAI's image editing API, then saves the result to a temporary S3
     * location pending the user's decision to save.
     *
     * The image is letterboxed to a square before being sent to OpenAI (which always
     * returns 1024×1024) and then cropped back to the original aspect ratio, so the
     * result aligns with the original without any zoom or shift.
     *
     * The temp file is automatically expired by an S3 lifecycle rule (see RECOLOURING_TEMP_DIR).
     * If the user decides to save, the "recoloured-image" service will copy it from the
     * temp path to its permanent location and record it in the DB.
     *
     * @param imageFile - The original image file from the user's local storage.
     * @param colorHex - The target color in hex format (e.g., "#ffbbfc").
     * @param area - The area to recolour ("wall" or "floor").
     * @param userId - The ID of the user making the request, used to namespace the temp path.
     * @returns The temp S3 path and a signed URL valid for 1 hour.
     */
    async enhanceImage(
        imageFile: File,
        colorHex: string,
        area: string,
        userId: string,
    ): Promise<{ tempPath: string; url: string }> {
        const rawBuffer = Buffer.from(await imageFile.arrayBuffer());
        const {
            squareBuffer,
            squareSize,
            offsetX,
            offsetY,
            originalWidth,
            originalHeight,
        } = await this.letterboxToSquare(rawBuffer);

        const openaiFile = await toFile(squareBuffer, "image.jpg", {
            type: "image/jpeg",
        });

        const prompt = [
            `Change the color of the ${area} to the color ${colorHex}.`,
            `Do NOT change anything else in the image except for the ${area}`,
        ].join(" ");

        console.log("[RecolouringService] Sending prompt to OpenAI:", prompt);

        const enhanceStart = Date.now();
        const result = await openai.images.edit({
            model: OPENAI_IMAGE_EDIT_MODEL,
            image: openaiFile,
            size: "1024x1024",
            quality: "low",
            output_format: "jpeg",
            output_compression: 100,
            prompt,
        });

        const b64 = result.data?.[0]?.b64_json;
        if (!b64) {
            throw new RecolouringError("Failed to generate recoloured image");
        }

        const squareResult = Buffer.from(b64, "base64");
        const croppedBuffer = await this.cropFromSquare(
            squareResult,
            squareSize,
            offsetX,
            offsetY,
            originalWidth,
            originalHeight,
        );

        const tempPath = `${RECOLOURING_TEMP_DIR}/${userId}/${Date.now()}.jpg`;
        await this.storage.upload(tempPath, croppedBuffer, {
            contentType: "image/jpeg",
        });

        const url = await this.storage.getSignedUrl?.(tempPath, {
            expiresIn: SIGNED_URL_EXPIRY_SECONDS,
        });
        if (!url) {
            throw new RecolouringError(
                "Failed to generate signed URL for recoloured image",
            );
        }

        console.log(
            `[RecolouringService] Image enhancement completed in ${((Date.now() - enhanceStart) / 1000).toFixed(2)}s`,
        );
        console.log(
            "[RecolouringService] Successfully enhanced image",
            tempPath,
        );
        return { tempPath, url };
    }

    /**
     * Suggest new colors for walls and floors based on the input image using OpenAI's
     * image analysis capabilities.
     * @param imageFile - The image file from the user's local storage.
     * @returns An object with 5 suggested colors in hex format.
     */
    async suggestColors(image: File | string): Promise<{ colors: string[] }> {
        let imageDataUri: string;
        if (image instanceof File) {
            const imageBuffer = await image.arrayBuffer();
            const base64 = Buffer.from(imageBuffer).toString("base64");
            const mimeType = image.type || "image/jpeg";
            imageDataUri = `data:${mimeType};base64,${base64}`;
        } else {
            imageDataUri = image;
        }

        const prompt =
            `Suggest ${COLOR_SUGGESTION_COUNT} wall/floor paint colors (hex) that complement this room's decor. ` +
            `Max two of them must be from the same hue — no three from the same color family. ` +
            `Reply only with exactly ${COLOR_SUGGESTION_COUNT} hex codes separated by commas, e.g.: #a1b2c3, #d4e5f6, #112233, #445566, #778899`;

        const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
        const MAX_ATTEMPTS = 3;

        let colors: string[] = [];

        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            console.log(
                `[RecolouringService] Sending prompt to OpenAI (attempt ${attempt}/${MAX_ATTEMPTS})`,
            );

            const attemptStart = Date.now();
            const response = await openai.chat.completions.create({
                model: OPENAI_VISION_MODEL,
                messages: [
                    {
                        role: "user",
                        content: [
                            { type: "text", text: prompt },
                            {
                                type: "image_url",
                                image_url: { url: imageDataUri },
                            },
                        ],
                    },
                ],
            });
            console.log(
                `[RecolouringService] OpenAI responded in ${((Date.now() - attemptStart) / 1000).toFixed(2)}s (attempt ${attempt})`,
            );

            const content = response.choices?.[0]?.message?.content;
            if (!content) {
                console.warn(
                    `[RecolouringService] Empty response on attempt ${attempt}`,
                );
                continue;
            }

            const parsed = content
                .split(",")
                .map((c) => c.trim().replace(/"/g, ""))
                .filter((c) => HEX_COLOR_RE.test(c));

            console.log(
                `[RecolouringService] Attempt ${attempt} parsed colors:`,
                parsed,
            );

            if (parsed.length === COLOR_SUGGESTION_COUNT) {
                colors = parsed;
                break;
            }

            console.warn(
                `[RecolouringService] Expected ${COLOR_SUGGESTION_COUNT} hex colors, got ${parsed.length}. Retrying...`,
            );
        }

        if (colors.length === 0) {
            throw new RecolouringError(
                `Failed to obtain ${COLOR_SUGGESTION_COUNT} valid hex color suggestions after ${MAX_ATTEMPTS} attempts`,
            );
        }

        console.log(
            "[RecolouringService] Generated color suggestions:",
            colors,
        );
        return { colors };
    }
}
