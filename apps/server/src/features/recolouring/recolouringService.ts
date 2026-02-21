import { toFile } from "openai";
import { openai } from "../../util/openai.js";
import { replicate } from "../../util/replicate.js";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { RECOLOURING_TEMP_DIR } from "../../constants/fileConstants.js";
import { RecolouringError } from "./recolouringError.js";

const SEGFORMER_MODEL =
    "simbrams/segformer-b5-finetuned-ade-640-640:a2e13e3527942cb26fd17f896cafd648875f80feeb842444f0cd253acc093cd0";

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
            const output = (await replicate.run(SEGFORMER_MODEL, {
                input: { image: imageUri },
            })) as Array<MaskResult>;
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

        const wall = segments.find((s) => s.label === "wall")?.mask ?? null;
        const floor = segments.find((s) => s.label === "floor")?.mask ?? null;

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
     * Enhance the image by recolouring the specified area (wall or floor) to the given
     * color using OpenAI's image editing API, then saves the result to a temporary S3
     * location pending the user's decision to save.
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
        const openaiFile = await toFile(imageFile, imageFile.name, {
            type: imageFile.type,
        });

        const prompt = [
            `Change the color of the ${area} to the color ${colorHex}.`,
            `Do NOT change the ${area === "wall" ? "floor" : "wall"}, ceilings, bed, windows, doors, chairs, tables, decorations, or any other parts of the image.`,
        ].join(" ");

        console.log("[RecolouringService] Sending prompt to OpenAI:", prompt);

        const result = await openai.images.edit({
            model: "gpt-image-1.5",
            image: openaiFile,
            prompt,
        });

        const b64 = result.data?.[0]?.b64_json;
        if (!b64) {
            throw new RecolouringError("Failed to generate recoloured image");
        }

        const buffer = Buffer.from(b64, "base64");
        const tempPath = `${RECOLOURING_TEMP_DIR}/${userId}/${Date.now()}.png`;
        await this.storage.upload(tempPath, buffer, {
            contentType: "image/png",
        });

        const url = await this.storage.getSignedUrl?.(tempPath, {
            expiresIn: 60 * 60,
        });
        if (!url) {
            throw new RecolouringError(
                "Failed to generate signed URL for recoloured image",
            );
        }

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
            `Suggest 5 wall/floor paint colors (hex) that complement this room's decor. ` +
            `Max two of them must be from the same hue — no three from the same color family. ` +
            `Reply only with: #color1, #color2, #color3, #color4, #color5`;

        console.log("[RecolouringService] Sending prompt to OpenAI:", prompt);

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: prompt },
                        { type: "image_url", image_url: { url: imageDataUri } },
                    ],
                },
            ],
        });

        const content = response.choices?.[0]?.message?.content;
        if (!content) {
            throw new RecolouringError("Failed to generate color suggestions");
        }

        const colors = content
            .split(",")
            .map((color) => color.trim().replace(/"/g, ""));
        console.log(
            "[RecolouringService] Generated color suggestions:",
            colors,
        );
        return { colors };
    }
}
