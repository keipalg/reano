import Replicate from "replicate";
import "dotenv/config";

export const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
});
