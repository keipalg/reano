import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import * as v from "valibot";
import { RecolouredImageError } from "./recolouredImageError.js";
import { RecolouredImagesService } from "./recolouredImagesService.js";

const recolouredService = new RecolouredImagesService();

const saveRecolouredImageSchema = v.pipe(
    v.object({
        // Either a direct file upload or a tempPath (S3 key) from a previous
        // enhance-image call are accepted. The route handler branches accordingly.
        file: v.optional(v.instance(File)),
        tempPath: v.optional(v.string()),
        sceneId: v.optional(v.string()),
        area: v.optional(v.picklist(["wall", "floor"])),
        hexCode: v.optional(v.string()),
        rgbValue: v.optional(v.string()),
        // TODO: pantoneCode and pantoneName should be resolved server-side from hexCode
        // via a dedicated Pantone lookup service, not accepted from the client.
    }),
    v.check(
        ({ file, tempPath }) => !!file || !!tempPath,
        "Either a file or a tempPath is required",
    ),
);

const recolouredImagesRoute = new Hono()
    /**
     * POST /api/recoloured-images
     * Save a recoloured image to S3 and create a record with metadata.
     * Body: FormData { file?: File, tempPath?: string, sceneId?: string, area?: "wall" | "floor", hexCode?: string, rgbValue?: string }
     * Exactly one of file or tempPath is required.
     * Response: { record: recoloured_image, url: string }
     */
    .post("/", sValidator("form", saveRecolouredImageSchema), async (c) => {
        const { file, tempPath, ...metadata } = c.req.valid("form");
        const userId = c.get("jwtPayload").id;

        try {
            let buffer: Buffer;
            let contentType: string;
            let fileExtension: string;

            if (file) {
                buffer = Buffer.from(await file.arrayBuffer());
                contentType = file.type;
                fileExtension = file.name.split(".").pop()!;
            } else {
                buffer = await recolouredService.readBuffer(tempPath!);
                contentType = "image/png";
                fileExtension = "png";
            }

            const result = await recolouredService.saveRecolouredImage({
                userId,
                ...metadata,
                buffer,
                contentType,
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
            const recolouredImages =
                await recolouredService.getRecolouredImages(userId);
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
