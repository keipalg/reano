import {
    and,
    asc,
    brandTable,
    eq,
    furnitureImageTable,
    furnitureTable,
    retailerTable,
    shoppingListItemTable,
    skuTable,
    type ShoppingListItem,
} from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { sql } from "drizzle-orm";
import {
    SIGNED_URL_EXPIRY_SECONDS,
    SIGNED_URL_TIMEOUT_MS,
} from "../../constants/fileConstants.js";
import { db } from "../../util/dbClient.js";
import { WishListError } from "./wishListError.js";

// Subquery: one thumbnail per SKU (first image by insertion order)
const firstImageSq = db
    .selectDistinctOn([furnitureImageTable.skuId], {
        skuId: furnitureImageTable.skuId,
        imageUrl: furnitureImageTable.path,
    })
    .from(furnitureImageTable)
    .orderBy(furnitureImageTable.skuId, furnitureImageTable.createdAt)
    .as("first_image");

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
    Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error("timeout")), ms),
        ),
    ]);

type AddToWishListInput = Pick<ShoppingListItem, "skuId">;

type UpdateWishListItemInput = Pick<ShoppingListItem, "status">;

export class WishListService {
    private storage: IStorageProvider;

    constructor() {
        const bucket = process.env.S3_BUCKET;
        const region = process.env.S3_REGION;
        if (!bucket || !region) {
            throw new Error("S3 bucket or region not set");
        }
        this.storage = createStorage(bucket, region);
    }

    private async signImageUrl(path: string | null): Promise<string | null> {
        if (!path) return null;
        try {
            return (
                (await withTimeout(
                    this.storage.getSignedUrl!(path, {
                        expiresIn: SIGNED_URL_EXPIRY_SECONDS,
                    }),
                    SIGNED_URL_TIMEOUT_MS,
                )) ?? path
            );
        } catch {
            return path;
        }
    }
    /**
     * Get all wish list items for a user, optionally filtered by status.
     * Joins sku and furniture for enriched data.
     * @param userId - ID of the user whose wish list to retrieve.
     * @param status - Optional status to filter items (e.g. "pending", "bought").
     * @returns Array of wish list items with related SKU and furniture data.
     */
    async getWishList(userId: string, status?: string) {
        const conditions = [eq(shoppingListItemTable.userId, userId)];
        if (status) {
            conditions.push(eq(shoppingListItemTable.status, status));
        }

        const items = await db
            .select({
                id: shoppingListItemTable.id,
                skuId: shoppingListItemTable.skuId,
                status: shoppingListItemTable.status,
                quantity: shoppingListItemTable.quantity,
                furnitureName: furnitureTable.name,
                skuPrice: skuTable.price,
                skuName: skuTable.name,
                retailerName: retailerTable.name,
                retailerPageUrl: skuTable.retailerPageUrl,
                imageUrl: firstImageSq.imageUrl,
            })
            .from(shoppingListItemTable)
            .leftJoin(skuTable, eq(shoppingListItemTable.skuId, skuTable.id))
            .leftJoin(
                furnitureTable,
                eq(skuTable.furnitureId, furnitureTable.id),
            )
            .leftJoin(brandTable, eq(furnitureTable.brandId, brandTable.id))
            .leftJoin(retailerTable, eq(skuTable.retailerId, retailerTable.id))
            .leftJoin(firstImageSq, eq(firstImageSq.skuId, skuTable.id))
            .where(and(...conditions))
            .orderBy(asc(shoppingListItemTable.addedAt));

        const signed = await Promise.all(
            items.map(async (item) => ({
                ...item,
                imageUrl: await this.signImageUrl(item.imageUrl),
            })),
        );
        console.log(
            "[WishListService] Retrieved wish list:",
            signed.length,
            "items",
        );
        return signed;
    }

    /**
     * Get a specific wish list item with related SKU and furniture data.
     * @param userId - ID of the user who owns the wish list item.
     * @param id - ID of the wish list item to retrieve.
     * @returns The wish list item with related SKU and furniture data.
     * @throws {WishListError} If the item is not found.
     */
    async getWishListItem(userId: string, id: string) {
        const res = await db
            .select({
                id: shoppingListItemTable.id,
                skuId: shoppingListItemTable.skuId,
                status: shoppingListItemTable.status,
                quantity: shoppingListItemTable.quantity,
                furnitureName: furnitureTable.name,
                skuPrice: skuTable.price,
                skuName: skuTable.name,
                retailerName: retailerTable.name,
                retailerPageUrl: skuTable.retailerPageUrl,
                imageUrl: firstImageSq.imageUrl,
            })
            .from(shoppingListItemTable)
            .leftJoin(skuTable, eq(shoppingListItemTable.skuId, skuTable.id))
            .leftJoin(
                furnitureTable,
                eq(skuTable.furnitureId, furnitureTable.id),
            )
            .leftJoin(brandTable, eq(furnitureTable.brandId, brandTable.id))
            .leftJoin(retailerTable, eq(skuTable.retailerId, retailerTable.id))
            .leftJoin(firstImageSq, eq(firstImageSq.skuId, skuTable.id))
            .where(
                and(
                    eq(shoppingListItemTable.id, id),
                    eq(shoppingListItemTable.userId, userId),
                ),
            )
            .limit(1);

        if (res.length === 0) {
            throw new WishListError("Wish list item not found");
        }
        const item = res[0];
        console.log("[WishListService] Retrieved wish list item:", item.id);
        return { ...item, imageUrl: await this.signImageUrl(item.imageUrl) };
    }

    /**
     * Add an item to the user's wish list.
     * If the user already has a pending item with the same skuId, increments its quantity by 1.
     * Otherwise inserts a new item with quantity 1 and status "pending".
     * @param userId - ID of the user who owns the wish list.
     * @param input - Data for the new wish list item (currently only skuId).
     * @returns The added or updated wish list item.
     */
    async addToWishList(
        userId: string,
        input: AddToWishListInput,
    ): Promise<ShoppingListItem> {
        const existing = await db.query.shoppingListItemTable.findFirst({
            where: and(
                eq(shoppingListItemTable.userId, userId),
                eq(shoppingListItemTable.skuId, input.skuId),
                eq(shoppingListItemTable.status, "pending"),
            ),
        });

        if (existing) {
            const res = await db
                .update(shoppingListItemTable)
                .set({ quantity: sql`${shoppingListItemTable.quantity} + 1` })
                .where(eq(shoppingListItemTable.id, existing.id))
                .returning();
            console.log(
                "[WishListService] Incremented existing item:",
                res[0].id,
            );
            return res[0];
        }

        const res = await db
            .insert(shoppingListItemTable)
            .values({ userId, ...input, quantity: 1, status: "pending" })
            .returning();
        console.log(
            "[WishListService] Added new item to wish list:",
            res[0].id,
        );
        return res[0];
    }

    /**
     * Remove an item from the user's wish list.
     * Deletes the item with the given id that belongs to the user.
     * @param userId - ID of the user who owns the wish list item.
     * @param id - ID of the wish list item to remove.
     * @throws {WishListError} If the item is not found.
     */
    async removeFromWishList(userId: string, id: string): Promise<void> {
        const res = await db
            .delete(shoppingListItemTable)
            .where(
                and(
                    eq(shoppingListItemTable.id, id),
                    eq(shoppingListItemTable.userId, userId),
                ),
            )
            .returning({ id: shoppingListItemTable.id });

        if (res.length === 0) {
            throw new WishListError("Wish list item not found");
        }
        console.log("[WishListService] Removed item from wish list:", id);
    }

    /**
     * Update the status of a wish list item.
     * Allows changing the status (e.g. from "pending" to "bought").
     * @param userId - ID of the user who owns the wish list item.
     * @param id - ID of the wish list item to update.
     * @param input - Data to update (currently only status).
     * @returns The updated wish list item.
     * @throws {WishListError} If the item is not found.
     */
    async updateWishListItem(
        userId: string,
        id: string,
        input: UpdateWishListItemInput,
    ): Promise<ShoppingListItem> {
        const res = await db
            .update(shoppingListItemTable)
            .set(input)
            .where(
                and(
                    eq(shoppingListItemTable.id, id),
                    eq(shoppingListItemTable.userId, userId),
                ),
            )
            .returning();

        if (res.length === 0) {
            throw new WishListError("Wish list item not found");
        }
        console.log("[WishListService] Updated wish list item:", res[0].id);
        return res[0];
    }

    /**
     * Increment the quantity of a wish list item by 1.
     * @param userId - ID of the user who owns the wish list item.
     * @param id - ID of the wish list item to increment.
     * @returns The updated wish list item with the new quantity.
     * @throws {WishListError} If the item is not found.
     */
    async incrementQuantity(
        userId: string,
        id: string,
    ): Promise<ShoppingListItem> {
        const res = await db
            .update(shoppingListItemTable)
            .set({ quantity: sql`${shoppingListItemTable.quantity} + 1` })
            .where(
                and(
                    eq(shoppingListItemTable.id, id),
                    eq(shoppingListItemTable.userId, userId),
                    eq(shoppingListItemTable.status, "pending"),
                ),
            )
            .returning();

        if (res.length === 0) {
            throw new WishListError(
                "Wish list item not found or is already marked as bought",
            );
        }
        console.log("[WishListService] Incremented quantity:", res[0].id);
        return res[0];
    }

    /**
     * Decrement the quantity of a wish list item by 1.
     * If quantity reaches 0, the item is deleted.
     * @param userId - ID of the user who owns the wish list item.
     * @param id - ID of the wish list item to decrement.
     * @returns The updated wish list item with the new quantity, or null if the item was deleted.
     * @throws {WishListError} If the item is not found.
     */
    async decrementQuantity(
        userId: string,
        id: string,
    ): Promise<ShoppingListItem | null> {
        const existing = await db.query.shoppingListItemTable.findFirst({
            where: and(
                eq(shoppingListItemTable.id, id),
                eq(shoppingListItemTable.userId, userId),
                eq(shoppingListItemTable.status, "pending"),
            ),
        });

        if (!existing) {
            throw new WishListError(
                "Wish list item not found or is already marked as bought",
            );
        }

        if (existing.quantity <= 1) {
            await db
                .delete(shoppingListItemTable)
                .where(eq(shoppingListItemTable.id, id));
            console.log(
                "[WishListService] Deleted item after decrement to 0:",
                id,
            );
            return null;
        }

        const res = await db
            .update(shoppingListItemTable)
            .set({ quantity: sql`${shoppingListItemTable.quantity} - 1` })
            .where(eq(shoppingListItemTable.id, id))
            .returning();
        console.log("[WishListService] Decremented quantity:", res[0].id);
        return res[0];
    }
}
