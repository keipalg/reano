import { skuTable } from "@reano/db";
import { eq } from "drizzle-orm";
import { db } from "../../util/dbClient.js";
import { getEbayAccessToken, getEbayBaseUrl } from "../../util/ebay.js";

interface EbayItemSummary {
    itemId: string;
    title: string;
    price: {
        value: string;
        currency: string;
    };
    condition: string;
    itemWebUrl: string;
}

interface EbaySearchResponse {
    itemSummaries?: EbayItemSummary[];
    total?: number;
}

// eBay Canada category IDs scoped to this app's domain
const EBAY_CATEGORY_IDS = {
    furniture: "103992", // Home & Garden > Furniture
} as const;

export interface EbayPriceRange {
    min: number;
    max: number;
    average: number;
    currency: string;
    totalListings: number;
    listings: Array<{
        title: string;
        price: number;
        condition: string;
        url: string;
    }>;
}

export class MarketplaceService {
    /**
     * Search eBay Canada for used/second-hand listings and return a price range in CAD.
     * @param query - Search term (e.g. furniture name)
     * @returns Price range summary with min, max, average and individual listings
     */
    /**
     * Look up a SKU by ID, then search eBay for used listings cheaper than the SKU's retail price.
     * @param skuId - UUID of the SKU
     * @returns Price range of affordable used listings, or null if none found
     */
    async searchEbayUsedItemsBySku(
        skuId: string,
    ): Promise<EbayPriceRange | null> {
        const sku = await db.query.skuTable.findFirst({
            where: eq(skuTable.id, skuId),
            columns: { name: true, price: true },
        });

        if (!sku) throw new Error(`SKU not found: ${skuId}`);

        const results = await this.searchEbayUsedItems(sku.name);
        if (!results) return null;

        const skuPrice = sku.price ? parseFloat(sku.price) : null;
        if (!skuPrice) return results;

        const affordableListings = results.listings.filter(
            (l) => l.price < skuPrice,
        );
        if (affordableListings.length === 0) return null;

        const prices = affordableListings.map((l) => l.price);
        return {
            ...results,
            min: parseFloat(Math.min(...prices).toFixed(2)),
            max: parseFloat(Math.max(...prices).toFixed(2)),
            average: parseFloat(
                (prices.reduce((sum, p) => sum + p, 0) / prices.length).toFixed(
                    2,
                ),
            ),
            totalListings: affordableListings.length,
            listings: affordableListings,
        };
    }

    async searchEbayUsedItems(query: string): Promise<EbayPriceRange | null> {
        console.log(`[MarketplaceService] Fetching "${query}"`);
        const token = await getEbayAccessToken();
        const baseUrl = getEbayBaseUrl();

        const url = new URL(`${baseUrl}/buy/browse/v1/item_summary/search`);
        url.searchParams.set("q", query);
        url.searchParams.set("fieldgroups", "MATCHING_ITEMS"); // match on title only
        url.searchParams.set("category_ids", EBAY_CATEGORY_IDS.furniture);
        url.searchParams.set("filter", "buyingOptions:{FIXED_PRICE}");
        // TODO - For used only
        // url.searchParams.set(
        //     "filter",
        //     "conditions:{USED},buyingOptions:{FIXED_PRICE}",
        // );

        const response = await fetch(url.toString(), {
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                // Target eBay Canada marketplace for CAD prices
                "X-EBAY-C-MARKETPLACE-ID": "EBAY_CA",
            },
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(
                `eBay search failed: ${error.errors?.[0]?.message ?? response.statusText}`,
            );
        }

        const data: EbaySearchResponse = await response.json();

        if (!data.itemSummaries || data.itemSummaries.length === 0) {
            console.log(
                `[MarketplaceService] Fetched 0 items. No matching listings found for "${query}"`,
            );
            return null;
        }

        console.log(
            `[MarketplaceService] Fetched ${data.itemSummaries.length} items`,
        );

        const prices = data.itemSummaries
            .map((item) => parseFloat(item.price.value))
            .filter((p) => !isNaN(p));

        if (prices.length === 0) return null;

        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const average = prices.reduce((sum, p) => sum + p, 0) / prices.length;
        const currency = data.itemSummaries[0].price.currency;

        return {
            min: parseFloat(min.toFixed(2)),
            max: parseFloat(max.toFixed(2)),
            average: parseFloat(average.toFixed(2)),
            currency,
            totalListings: data.total ?? data.itemSummaries.length,
            listings: data.itemSummaries.map((item) => ({
                title: item.title,
                price: parseFloat(item.price.value),
                condition: item.condition,
                url: item.itemWebUrl,
            })),
        };
    }
}
