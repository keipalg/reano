import { Hono } from "hono";
import { MarketplaceService } from "./marketplaceService.js";

const marketplaceService = new MarketplaceService();

const marketplaceRoute = new Hono()
    /**
     * GET /api/marketplace/search?q=<item name>
     * Search for used/second-hand listings by a search term across marketplaces.
     * Query: { q: string }
     * Response: { priceRange: EbayPriceRange | null }
     */
    /**
     * GET /api/marketplace/sku/:skuId
     * Search for used listings on eBay for a specific SKU, filtered to items cheaper than its retail price.
     * Response: { priceRange: EbayPriceRange | null }
     */
    .get("/sku/:skuId", async (c) => {
        const skuId = c.req.param("skuId");

        try {
            const priceRange = await marketplaceService.searchEbayUsedItemsBySku(skuId);
            return c.json({ priceRange });
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    .get("/search", async (c) => {
        const query = c.req.query("q");

        if (!query) {
            return c.json({ error: "Missing query param: q" }, 400);
        }

        try {
            const priceRange = await marketplaceService.searchEbayUsedItems(query);
            return c.json({ priceRange });
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    });

export default marketplaceRoute;
