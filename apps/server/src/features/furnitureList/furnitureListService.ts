import { type NeonDbTx, type SQL, skuTable, furnitureTable, furnitureCategoryTable, brandTable, retailerTable, furnitureImageTable, object3DTable, eq, and, gte, lte, gt, lt, asc } from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { FurnitureListError } from "./furnitureListError.js";

/**
 * Service for handling furniture list
 */
export class FurnitureListService {
    private storage: IStorageProvider;

    constructor(private readonly db: NeonDbTx) {
        const bucket = process.env.S3_BUCKET;
        const region = process.env.S3_REGION;
        if (!bucket || !region) {
            throw new Error("S3 bucket or region not set");
        }
        this.storage = createStorage(bucket, region);
    }

    /**
     * Retrieve room types with their associated furniture categories
     */
    async getFurnitureCategories() {
        return await this.db.query.roomTypeTable.findMany({
            orderBy: (table, {asc}) => asc(table.name),
            with: {
                roomFurniture: {
                    with: {
                        furnitureCategory: true,
                    },
                },
            },
        });
    }

    /**
    * Retrieve filter options (categories, brands, colors)
    */
    async getFilterOptions() {
        const [categories, brands, colors] = await Promise.all([
            this.db.query.furnitureCategoryTable.findMany({
                orderBy: (table, { asc }) => asc(table.name),
            }),
            this.db.query.brandTable.findMany({
                orderBy: (table, { asc }) => asc(table.name),
            }),
            this.db
                .selectDistinct({ color: skuTable.color })
                .from(skuTable)
                .orderBy(asc(skuTable.color)),
        ]);

        return {
            categories,
            brands,
            colors: colors.map((row) => row.color).filter(Boolean),
        };
    }

    /**
     * Retrieve SKU-based furniture list with optional filters.
     * All parameters are optional — omit to skip that filter.
     *
     * @param categoryId - UUID of the furniture category to filter by
     * @param priceRange - Price tier relative to the category's mid price range:
     *   - "lower"   ($)  : sku.price < category.midPriceRangeLow
     *   - "average" ($$) : category.midPriceRangeLow <= sku.price <= category.midPriceRangeHigh
     *   - "higher"  ($$$): sku.price > category.midPriceRangeHigh
     * @param brandId - UUID of the brand to filter by
     * @param color - Exact color string to filter by (e.g. "blue", "red")
     */
    async getFurnitureList(categoryId?: string, priceRange?: string, brandId?: string, color?: string) {
        if (priceRange && !["lower", "average", "higher"].includes(priceRange)) {
            throw new FurnitureListError("Invalid price range. Must be 'lower', 'average', or 'higher'");
        }

        const conditions: SQL[] = [];
        if (categoryId) {
            conditions.push(eq(furnitureTable.furnitureCtegoryId, categoryId));
        }
        if (priceRange === "lower") {
            conditions.push(lt(skuTable.price, furnitureCategoryTable.midPriceRangeLow));
        } else if (priceRange === "average") {
            conditions.push(gte(skuTable.price, furnitureCategoryTable.midPriceRangeLow));
            conditions.push(lte(skuTable.price, furnitureCategoryTable.midPriceRangeHigh));
        } else if (priceRange === "higher") {
            conditions.push(gt(skuTable.price, furnitureCategoryTable.midPriceRangeHigh));
        }
        if (brandId) {
            conditions.push(eq(brandTable.id, brandId));
        }
        if (color) {
            const normalizedColor = color.startsWith("#") ? color : `#${color}`;
            conditions.push(eq(skuTable.color, normalizedColor));
        }

        try {
            const rows = await this.db
                .select()
                .from(skuTable)
                .leftJoin(furnitureTable, eq(skuTable.furnitureId, furnitureTable.id))
                .leftJoin(furnitureCategoryTable, eq(furnitureTable.furnitureCtegoryId, furnitureCategoryTable.id))
                .leftJoin(brandTable, eq(furnitureTable.brandId, brandTable.id))
                .leftJoin(retailerTable, eq(skuTable.retailerId, retailerTable.id))
                .leftJoin(furnitureImageTable, eq(furnitureImageTable.skuId, skuTable.id))
                .leftJoin(object3DTable, eq(object3DTable.skuId, skuTable.id))
                .where(conditions.length > 0 ? and(...conditions) : undefined);

            const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
                Promise.race([promise, new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

            return await Promise.all(
                rows.map(async (row) => {
                    if (!row.furniture_image) return row;
                    try {
                        const signedUrl = await withTimeout(
                            this.storage.getSignedUrl!(row.furniture_image.path, { expiresIn: 60 * 60 }),
                            5000,
                        );
                        return {
                            ...row,
                            furniture_image: { ...row.furniture_image, path: signedUrl ?? row.furniture_image.path },
                        };
                    } catch {
                        return row;
                    }
                }),
            );
        } catch (error: unknown) {
            console.error("Error retrieving furniture list:", error);
            throw new FurnitureListError("Failed to retrieve furniture list");
        }
    }

    /**
     * Retrieve furniture information with details by sku id
     * @param skuId
     */
    async getFurnitureBySkuId(skuId: string) {
        try {
            const result = await this.db.query.skuTable.findFirst({
                where: (table, { eq }) => eq(table.id, skuId),
                with: {
                    furniture: {
                        with: {
                            category: true,
                            brand: true,
                        },
                    },
                    retailer: true,
                    images: true,
                    object3d: true,
                },
            });
            if (!result) {
                throw new FurnitureListError("SKU not found");
            }
            return result;
        } catch (error: unknown) {
            if (error instanceof FurnitureListError) throw error;
            console.error("Error retrieving furniture by SKU ID:", error);
            throw new FurnitureListError("Failed to retrieve furniture details");
        }
    }
}
