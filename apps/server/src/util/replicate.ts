import Replicate from "replicate";
import "dotenv/config";

export const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
});

export const SEGFORMER_MODEL =
    "simbrams/segformer-b5-finetuned-ade-640-640:a2e13e3527942cb26fd17f896cafd648875f80feeb842444f0cd253acc093cd0";
