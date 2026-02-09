import "dotenv/config";
import Replicate from "replicate";
import { RecolouringError } from "./recolouringError.js";

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN!,
});

const MODEL =
    "simbrams/segformer-b5-finetuned-ade-640-640:a2e13e3527942cb26fd17f896cafd648875f80feeb842444f0cd253acc093cd0";

export type MaskResult = {
    mask: string;
    label: string;
    score: number;
};

export async function generateMasksWithSegFormer(
    imageDataURI: string,
): Promise<Array<MaskResult>> {
    const input = {
        image: imageDataURI,
    };

    console.log("Generating mask with Replicate API...");

    try {
        const output = (await replicate.run(MODEL, {
            input,
        })) as Array<MaskResult>;
        console.log("Mask generation output:", output);
        return output;
    } catch (error: unknown) {
        console.error("Error when generateing mask with Replicate API:", error);
        throw new RecolouringError(
            "Failed to generate masks with Replicate API",
        );
    }
}
