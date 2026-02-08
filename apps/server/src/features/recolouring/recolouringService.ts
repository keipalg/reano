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
}
