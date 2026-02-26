import { type NeonDbTx, type SQL, skuTable, furnitureTable, furnitureCategoryTable, brandTable, retailerTable, furnitureImageTable, object3DTable, roomFurnitureTable, eq, and, gte, lte, asc } from "@reano/db";
import { inArray } from "drizzle-orm";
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
     * @param categoryIds - UUIDs of furniture categories to filter by (OR logic)
     * @param brandIds - UUIDs of brands to filter by (OR logic)
     * @param minPrice - Minimum absolute price (inclusive)
     * @param maxPrice - Maximum absolute price (inclusive)
     * @param color - Exact hex color string to filter by (e.g. "#FF0000")
     */
    async getFurnitureList(categoryIds?: string[], brandIds?: string[], minPrice?: number, maxPrice?: number, colors?: string[], roomTypeId?: string) {
        const conditions: SQL[] = [];

        if (roomTypeId) {
            const roomCategoryRows = await this.db
                .select({ categoryId: roomFurnitureTable.furnitureId })
                .from(roomFurnitureTable)
                .where(eq(roomFurnitureTable.roomId, roomTypeId));
            const roomCategoryIds = roomCategoryRows
                .map((r) => r.categoryId)
                .filter((id): id is string => id !== null);
            if (roomCategoryIds.length > 0) {
                conditions.push(inArray(furnitureTable.furnitureCtegoryId, roomCategoryIds));
            }
        }

        if (categoryIds && categoryIds.length > 0) {
            conditions.push(inArray(furnitureTable.furnitureCtegoryId, categoryIds));
        }
        if (brandIds && brandIds.length > 0) {
            conditions.push(inArray(brandTable.id, brandIds));
        }
        if (minPrice !== undefined) {
            conditions.push(gte(skuTable.price, String(minPrice)));
        }
        if (maxPrice !== undefined) {
            conditions.push(lte(skuTable.price, String(maxPrice)));
        }
        if (colors && colors.length > 0) {
            const normalizedColors = colors.map((c) => (c.startsWith("#") ? c : `#${c}`));
            conditions.push(inArray(skuTable.color, normalizedColors));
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

            // Group rows by sku.id, collecting all images per SKU.
            type ImageRow = { id: string; skuId: string; path: string; createdAt: Date; updatedAt: Date };
            type GroupedItem = Omit<(typeof rows)[0], "furniture_image"> & { images: ImageRow[] };

            const grouped = new Map<string, GroupedItem>();
            for (const row of rows) {
                const existing = grouped.get(row.sku.id);
                if (existing) {
                    if (row.furniture_image) existing.images.push(row.furniture_image);
                } else {
                    const { furniture_image, ...rest } = row;
                    grouped.set(row.sku.id, {
                        ...rest,
                        images: furniture_image ? [furniture_image] : [],
                    });
                }
            }

            // Sign all image paths in parallel.
            return await Promise.all(
                [...grouped.values()].map(async (item) => {
                    const signedImages = await Promise.all(
                        item.images.map(async (img) => {
                            try {
                                const signedUrl = await withTimeout(
                                    this.storage.getSignedUrl!(img.path, { expiresIn: 60 * 60 }),
                                    5000,
                                );
                                return { ...img, path: signedUrl ?? img.path };
                            } catch {
                                return img;
                            }
                        }),
                    );
                    return { ...item, images: signedImages };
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
