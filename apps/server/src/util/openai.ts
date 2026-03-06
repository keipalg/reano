import OpenAI from "openai";
import "dotenv/config";

export const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export const OPENAI_IMAGE_EDIT_MODEL = "gpt-image-1.5";
// export const OPENAI_IMAGE_EDIT_MODEL = "gpt-4-turbo";
export const OPENAI_VISION_MODEL = "gpt-4o";
