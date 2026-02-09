import { Hono } from "hono";
import { RecolouringService } from "./recolouringService.js";
import { RecolouringError } from "./recolouringError.js";

const recolouringRoute = new Hono();

/**
 * POST /api/recolouring/generate-mask
 * Body: FormData with "image" field containing the image file
 * Response: { masks: { wall: string | null, floor: string | null } }
 */
recolouringRoute.post("/generate-masks", async (c) => {
    try {
        // Parse and check input
        const body = await c.req.parseBody();
        const file = body["image"];

        if (!file || !(file instanceof File)) {
            return c.json({ error: "Image file is required." }, 400);
        }

        const imageBuffer = await file.arrayBuffer();
        console.log(`Received image: ${file.name}, size: ${file.size} bytes`);

        // Call process image in service
        const result = await new RecolouringService().generateMasks(
            imageBuffer,
            file.name,
        );

        return c.json({
            masks: result,
        });
    } catch (error: unknown) {
        if (error instanceof RecolouringError) {
            return c.json({ error: error.message }, 400);
        }
        console.error("Error generating mask:", error);
        return c.json({ error: "Failed to process image" }, 500);
    }
});

export default recolouringRoute;
