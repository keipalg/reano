import { Hono } from "hono";
import { GalleryError, GalleryService } from "./galleryService.js";

const galleryService = new GalleryService();

const galleryRoute = new Hono()
    /**
     * GET /api/gallery/favorites
     * List all favorited screenshots and recoloured images for the authenticated user.
     * Response: { screenshots: Array<{ record, url }>, recolouredImages: Array<{ record, url }> }
     */
    .get("/favorites", async (c) => {
        const userId = c.get("jwtPayload").id;
        try {
            const favorites = await galleryService.getFavorites(userId);
            return c.json(favorites);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * POST /api/gallery/favorites/:type/:id
     * Add an item to the user's favorites.
     * :type — "screenshot" | "recoloured-image"
     * Response: { message: string }
     */
    .post("/favorites/:type/:id", async (c) => {
        const type = c.req.param("type") as "screenshot" | "recoloured-image";
        const id = c.req.param("id");
        const userId = c.get("jwtPayload").id;
        if (type !== "screenshot" && type !== "recoloured-image") {
            return c.json({ error: "Invalid type" }, 400);
        }
        try {
            await galleryService.addFavorite(userId, type, id);
            return c.json({ message: "Added to favorites" }, 201);
        } catch (e: any) {
            if (e instanceof GalleryError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * DELETE /api/gallery/favorites/:type/:id
     * Remove an item from the user's favorites.
     * :type — "screenshot" | "recoloured-image"
     * Response: { message: string }
     */
    .delete("/favorites/:type/:id", async (c) => {
        const type = c.req.param("type") as "screenshot" | "recoloured-image";
        const id = c.req.param("id");
        const userId = c.get("jwtPayload").id;
        if (type !== "screenshot" && type !== "recoloured-image") {
            return c.json({ error: "Invalid type" }, 400);
        }
        try {
            await galleryService.removeFavorite(userId, type, id);
            return c.json({ message: "Removed from favorites" });
        } catch (e: any) {
            if (e instanceof GalleryError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * GET /api/gallery/scene/:sceneId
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
