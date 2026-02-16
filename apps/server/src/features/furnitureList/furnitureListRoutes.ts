import { Hono } from "hono";
import { FurnitureListService } from "./furnitureListService.js";
import { RecommendationService } from "./recommendationService.js";
import { FurnitureListError } from "./furnitureListError.js";
import { RecommendationError } from "./recommendationError.js";
import { db } from "../../util/dbClient.js";

const furnitureListRoutes = new Hono();

// Route for furniture category list
furnitureListRoutes.get("/category", async (c) => {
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
});

// Route for furniture filter options
furnitureListRoutes.get("/filters", async (c) => {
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
});

// Route for furniture list with optional filters
furnitureListRoutes.get("/", async (c) => {
    const furnitureListService = new FurnitureListService(db);
    const categoryId = c.req.query("categoryId");
    const priceRange = c.req.query("priceRange"); // "lower" | "average" | "higher"
    const brandId = c.req.query("brandId");
    const color = c.req.query("color");
    try {
        const result = await furnitureListService.getFurnitureList(categoryId, priceRange, brandId, color);
        return c.json(result);
    } catch (e: any) {
        if (e instanceof FurnitureListError) {
            return c.json({ error: e.message }, 400);
        }
        return c.json({ error: e.message }, 500);
    }
});

// Route for furniture by sku id
furnitureListRoutes.get("/:skuId", async (c) => {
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
});

// Route for fetching stored recommendations for a vision board
furnitureListRoutes.get("/recommendations/:visionBoardId", async (c) => {
    const recommendationService = new RecommendationService(db);
    const visionBoardId = c.req.param("visionBoardId");
    try {
        const result = await recommendationService.getStoredRecommendations(visionBoardId);
        return c.json(result);
    } catch (e: any) {
        if (e instanceof RecommendationError) {
            return c.json({ error: e.message }, 404);
        }
        return c.json({ error: e.message }, 500);
    }
});

export default furnitureListRoutes;
