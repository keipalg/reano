import { Hono } from "hono";
import { FurnitureListService } from "./furnitureListService.js";
import { RecommendationService } from "./recommendationService.js";
import { db } from "../../util/dbClient.js";

const furnitureListRoutes = new Hono();

// Route for furniture category list
furnitureListRoutes.get("/category", async (c) => {
    const furnitureListService = new FurnitureListService(db);
    const result = await furnitureListService.getFurnitureCategories();
    return c.json(result);
});

// Route for furniture filter options
furnitureListRoutes.get("/filters", async (c) => {
    const furnitureListService = new FurnitureListService(db);
    const result = await furnitureListService.getFilterOptions();
    return c.json(result);
});

// Route for furniture list with optional filters
furnitureListRoutes.get("/", async (c) => {
    const furnitureListService = new FurnitureListService(db);
    const categoryId = c.req.query("categoryId");
    const priceRange = c.req.query("priceRange"); // "lower" | "average" | "higher"
    const brandId = c.req.query("brandId");
    const color = c.req.query("color");
    const result = await furnitureListService.getFurnitureList(categoryId, priceRange, brandId, color);
    return c.json(result);
});

// Route for furniture by sku id
furnitureListRoutes.get("/:skuId", async (c) => {
    const furnitureListService = new FurnitureListService(db);
    const skuId = c.req.param("skuId");
    const result = await furnitureListService.getFurnitureBySkuId(skuId);
    if (!result) {
        return c.json({ error: "SKU not found" }, 404);
    }
    return c.json(result);
});

// Route for fetching stored recommendations for a vision board
furnitureListRoutes.get("/recommendations/:visionBoardId", async (c) => {
    const recommendationService = new RecommendationService(db);
    const visionBoardId = c.req.param("visionBoardId");
    const result = await recommendationService.getStoredRecommendations(visionBoardId);
    return c.json(result);
});

export default furnitureListRoutes;
