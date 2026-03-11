import { Hono } from "hono";
import { FurnitureListService } from "./furnitureListService.js";
import { RecommendationService } from "./recommendationService.js";
import { FurnitureListError } from "./furnitureListError.js";
import { RecommendationError } from "./recommendationError.js";
import { db } from "../../util/dbClient.js";
import { vision_board, eq, and } from "@reano/db";

const furnitureListRoutes = new Hono()
    // Route for furniture category list
    .get("/category", async (c) => {
        const furnitureListService = new FurnitureListService(db);
        try {
            const result = await furnitureListService.getFurnitureCategories();
            return c.json(result);
        } catch (e: any) {
            if (e instanceof FurnitureListError) {
                return c.json({ error: e.message }, 500);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    // Route for furniture filter options
    .get("/filters", async (c) => {
        const furnitureListService = new FurnitureListService(db);
        try {
            const result = await furnitureListService.getFilterOptions();
            return c.json(result);
        } catch (e: any) {
            if (e instanceof FurnitureListError) {
                return c.json({ error: e.message }, 500);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    // Route for furniture list with optional filters
    .get("/", async (c) => {
        const furnitureListService = new FurnitureListService(db);
        const categoryIds = c.req.query("categoryIds")?.split(",").filter(Boolean);
        const brandIds = c.req.query("brandIds")?.split(",").filter(Boolean);
        const minPriceRaw = c.req.query("minPrice");
        const maxPriceRaw = c.req.query("maxPrice");
        const minPrice = minPriceRaw !== undefined ? Number(minPriceRaw) : undefined;
        const maxPrice = maxPriceRaw !== undefined ? Number(maxPriceRaw) : undefined;
        const colors = c.req.query("colors")?.split(",").filter(Boolean);
        const roomTypeId = c.req.query("roomTypeId") || undefined;
        try {
            const result = await furnitureListService.getFurnitureList(categoryIds, brandIds, minPrice, maxPrice, colors, roomTypeId);
            return c.json(result);
        } catch (e: any) {
            if (e instanceof FurnitureListError) {
                return c.json({ error: e.message }, 400);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    // Route for furniture by sku id
    .get("/:skuId", async (c) => {
        const furnitureListService = new FurnitureListService(db);
        const skuId = c.req.param("skuId");
        try {
            const result = await furnitureListService.getFurnitureBySkuId(skuId);
            return c.json(result);
        } catch (e: any) {
            if (e instanceof FurnitureListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    // Route for generating SKU embeddings (run once or when new SKUs are added)
    .post("/embeddings/generate", async (c) => {
        const recommendationService = new RecommendationService(db);
        try {
            const force = c.req.query("force") === "true";
            const result = await recommendationService.generateSkuEmbeddings(force);
            return c.json(result);
        } catch (e: any) {
            if (e instanceof RecommendationError) {
                return c.json({ error: e.message }, 500);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    // Route for fetching stored recommendations for a vision board
    .get("/recommendations/:visionBoardId", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json({ error: "Unauthorized: Missing or invalid token" }, 401);
        }

        const visionBoardId = c.req.param("visionBoardId");
        console.log("[recommendations] request received — visionBoardId:", visionBoardId, "userId (payload.id):", payload.id);

        // Verify the vision board belongs to the requesting user
        const vb = await db.query.vision_board.findFirst({
            where: and(
                eq(vision_board.id, visionBoardId),
                eq(vision_board.userId, payload.id),
            ),
        });
        if (!vb) {
            console.log("[recommendations] vision board not found — visionBoardId:", visionBoardId, "userId:", payload.id);
            return c.json({ error: "Vision board not found" }, 404);
        }

        const recommendationService = new RecommendationService(db);
        try {
            const stored = await recommendationService.getStoredRecommendations(visionBoardId);
            console.log("[recommendations] stored count:", stored.length);
            if (stored.length > 0) {
                return c.json(stored);
            }
            // No stored recommendations yet — generate and store them now
            console.log("[recommendations] no stored recommendations, generating...");
            const generated = await recommendationService.getRecommendations(visionBoardId);
            console.log("[recommendations] generated count:", generated.length);
            return c.json(generated);
        } catch (e: any) {
            console.error("[recommendations] error:", e.message);
            if (e instanceof RecommendationError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    });

export default furnitureListRoutes;
