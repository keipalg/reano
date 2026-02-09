import { toFile } from "openai";
import { openai } from "../../util/openai.js";
import { RecolouringError } from "./recolouringError.js";
import { generateMasksWithSegFormer } from "./segmentation.js";

export class RecolouringService {
    /**
     * Convert ArrayBuffer to base64 data URI for Replicate
     * @param imageBuffer - The image file buffer
     * @param mimeType - Image MIME type (e.g., "image/png")
     * @returns Base64 data URI string
     */
    private bufferToDataURI(
        imageBuffer: ArrayBuffer,
        mimeType: string,
    ): string {
        const buffer = Buffer.from(imageBuffer);
        const base64 = buffer.toString("base64");
        return `data:${mimeType};base64,${base64}`;
    }

    /**
     * Process the input image to generate wall and floor masks using the Replicate API.
     * @param imageBuffer - The image file buffer
     * @param fileName - The original file name (used to determine MIME type)
     * @returns An object containing wall and floor mask URLs (or null if not found)
     */
    async generateMasks(
        imageBuffer: ArrayBuffer,
        fileName: string,
    ): Promise<{ wall: string | null; floor: string | null }> {
        // Determine MIME type
        const extension = fileName.split(".").pop()?.toLowerCase();
        const supportedTypes = ["jpg", "jpeg", "png"];
        if (!extension || !supportedTypes.includes(extension)) {
            throw new RecolouringError(`Unsupported file type: .${extension}`);
        }

        const mimeType = extension === "png" ? "image/png" : "image/jpeg";

        // Convert to data & generate masks
        const imageDataURI = this.bufferToDataURI(imageBuffer, mimeType);
        console.log("Processing image for mask generation...");
        const segments = await generateMasksWithSegFormer(imageDataURI);

        // Extract wall and floor masks
        const wall = segments.find((s) => s.label === "wall")?.mask || null;
        const floor = segments.find((s) => s.label === "floor")?.mask || null;

        if (!wall && !floor) {
            throw new RecolouringError(
                "Unable to find wall or floor segments in the image. Please ensure the image clearly shows walls and floors.",
            );
        }

        return { wall, floor };
    }

    /**
     * Enhance the image by recolouring the specified area (wall or floor)
     * to the given color using OpenAI's image editing API.
     * @param imageFile - The original image file to be recoloured
     * @param colorHex - The target color in hex format (e.g., "#ffbbfc")
     * @param area  - The area to recolour ("wall" or "floor")
     * @returns A Buffer containing the recoloured image data
     */
    async enhanceImage(
        imageFile: File,
        colorHex: string,
        area: string,
    ): Promise<Buffer> {
        const openaiFile = await toFile(imageFile, imageFile.name, {
            type: imageFile.type || "image/png",
        });

        const prompt = [
            `Change the color of the ${area} to the color ${colorHex}.`,
            `Do NOT change the ${area === "wall" ? "floor" : "wall"}, ceilings, bed, windows, doors, chairs, tables, decorations, or any other parts of the image.`,
        ].join(" ");

        console.log("Sending prompt to OpenAI:", prompt);

        const result = await openai.images.edit({
            model: "gpt-image-1.5",
            image: openaiFile,
            prompt,
        });

        const b64 = result.data?.[0]?.b64_json;
        if (!b64) {
            throw new RecolouringError("Failed to generate recoloured image");
        }

        return Buffer.from(b64, "base64");
    }
}
