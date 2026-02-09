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

/**
 * POST /api/recolouring/enhance-image
 * Body: FormData with:
 *   - "image": image file
 *   - "colorHex": color in hex format (e.g., "#ffbbfc")
 *   - "area": "wall" or "floor"
 * Response: Recoloured image file
 */
recolouringRoute.post("/enhance-image", async (c) => {
    try {
        // Parse input & validate input
        const body = await c.req.parseBody();
        const { image: file, colorHex, area } = body;

        if (!file || !(file instanceof File)) {
            return c.json({ error: "Image file is required." }, 400);
        }

        if (!colorHex || typeof colorHex !== "string") {
            return c.json(
                { error: "colorHex is required (e.g., #ffbbfc)." },
                400,
            );
        }

        if (!area || (area !== "wall" && area !== "floor")) {
            return c.json({ error: "area must be 'wall' or 'floor'." }, 400);
        }

        // Call the enhanceImage service
        console.log(
            `Recolouring ${area} to ${colorHex} for image: ${file.name}`,
        );

        const service = new RecolouringService();
        const startTime = Date.now();

        const recolouredBuffer = await service.enhanceImage(
            file,
            colorHex,
            area,
        );

        const processingTime = Date.now() - startTime;
        console.log(`Processing completed in ${processingTime}ms`);

        // Return the recoloured image
        return c.body(new Uint8Array(recolouredBuffer), 200, {
            "Content-Type": "image/png",
            "Content-Disposition": `attachment; filename="recoloured-${file.name}"`,
            "X-Processing-Time-Ms": processingTime.toString(),
        });
    } catch (error: unknown) {
        if (error instanceof RecolouringError) {
            return c.json({ error: error.message }, 400);
        }
        console.error("Error recolouring image:", error);
        return c.json({ error: "Failed to recolour image" }, 500);
    }
});

export default recolouringRoute;
