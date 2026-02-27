import { Hono } from "hono";
import { GalleryService } from "./galleryService.js";

const galleryService = new GalleryService();

const galleryRoute = new Hono()
    /**
     * GET /api/recoloured-images/scene/:sceneId
     * Get all recoloured images for a specific scene.
     * Response: { recolouredImages: Array<{ id, path, area, hexCode, createdAt, url }> }
     */
    .get("/scene/:sceneId", async (c) => {
        const sceneId = c.req.param("sceneId");

        try {
            const recolouredImages =
                await galleryService.getRecolouredImagesBySceneId(sceneId);
            return c.json({ recolouredImages });
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    });
export default galleryRoute;
