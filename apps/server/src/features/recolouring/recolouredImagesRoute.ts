import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import * as v from "valibot";
import { RecolouredImageError } from "./recolouredImageError.js";
import { RecolouredImagesService } from "./recolouredImagesService.js";

const recolouredService = new RecolouredImagesService();

const saveRecolouredImageSchema = v.object({
    file: v.instance(File),
    sceneId: v.optional(v.string()),
    area: v.optional(v.picklist(["wall", "floor"])),
    hexCode: v.optional(v.string()),
    rgbValue: v.optional(v.string()),
    // TODO: pantoneCode and pantoneName should be resolved server-side from hexCode
    // via a dedicated Pantone lookup service, not accepted from the client.
});

const recolouredImagesRoute = new Hono()
    /**
     * POST /api/recoloured-images
     * Save a recoloured image to S3 and create a record with metadata.
     * Body: FormData { file: File, sceneId?: string, area?: "wall" | "floor", hexCode?: string, rgbValue?: string }
     * Response: { record: recoloured_image, url: string }
     */
    .post("/", sValidator("form", saveRecolouredImageSchema), async (c) => {
        const { file, ...metadata } = c.req.valid("form");
        const userId = c.get("jwtPayload").id;

        try {
            const buffer = Buffer.from(await file.arrayBuffer());
            const fileExtension = file.name.split(".").pop()!;

            const result = await recolouredService.saveRecolouredImage({
                userId,
                ...metadata,
                buffer,
                contentType: file.type,
                fileExtension,
            });
            return c.json(result, 201);
        } catch (e: any) {
            if (e instanceof RecolouredImageError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * GET /api/recoloured-images
     * List all recoloured images for the authenticated user.
     * Response: { recolouredImages: recoloured_image[] }
     */
    .get("/", async (c) => {
        const userId = c.get("jwtPayload").id;

        try {
            const recolouredImages = await recolouredService.getRecolouredImages(userId);
            return c.json({ recolouredImages });
        } catch (e: any) {
            if (e instanceof RecolouredImageError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * GET /api/recoloured-images/:id
     * Get a single recoloured image's details (Pantone codes, metadata) with a signed URL.
     * Response: { record: recoloured_image, url: string }
     */
    .get("/:id", async (c) => {
        const id = c.req.param("id");
        const userId = c.get("jwtPayload").id;

        try {
            const result = await recolouredService.getRecolouredImageById(userId, id);
            return c.json(result);
        } catch (e: any) {
            if (e instanceof RecolouredImageError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * DELETE /api/recoloured-images/:id
     * Delete a recoloured image record and its associated S3 file.
     * Response: { message: string }
     */
    .delete("/:id", async (c) => {
        const id = c.req.param("id");
        const userId = c.get("jwtPayload").id;

        try {
            await recolouredService.deleteRecolouredImage(userId, id);
            return c.json({ message: "Recoloured image deleted successfully" });
        } catch (e: any) {
            if (e instanceof RecolouredImageError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    });

export default recolouredImagesRoute;
