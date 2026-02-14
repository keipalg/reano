import {
    and,
    brandTable,
    eq,
    furnitureTable,
    retailerTable,
    shoppingListItemTable,
    skuTable,
    type ShoppingListItem,
} from "@reano/db";
import { sql } from "drizzle-orm";
import { db } from "../../util/dbClient.js";
import { ShoppingListError } from "./shoppingListError.js";

type AddToShoppingListInput = Pick<ShoppingListItem, "skuId">;

type UpdateShoppingListItemInput = Pick<ShoppingListItem, "status">;

export class ShoppingListService {
    /**
     * Get all shopping list items for a user, optionally filtered by status.
     * Joins sku and furniture for enriched data.
     * @param userId - ID of the user whose shopping list to retrieve.
     * @param status - Optional status to filter items (e.g. "pending", "bought").
     * @returns Array of shopping list items with related SKU and furniture data.
     */
    async getShoppingList(userId: string, status?: string) {
        const conditions = [eq(shoppingListItemTable.userId, userId)];
        if (status) {
            conditions.push(eq(shoppingListItemTable.status, status));
        }

        return db
            .select({
                id: shoppingListItemTable.id,
                status: shoppingListItemTable.status,
                quantity: shoppingListItemTable.quantity,
                furnitureName: furnitureTable.name,
                brandName: brandTable.name,
                skuPrice: skuTable.price,
                skuName: skuTable.name,
                retailerName: retailerTable.name,
                retailerPageUrl: skuTable.retailerPageUrl,
            })
            .from(shoppingListItemTable)
            .leftJoin(skuTable, eq(shoppingListItemTable.skuId, skuTable.id))
            .leftJoin(
                furnitureTable,
                eq(skuTable.furnitureId, furnitureTable.id),
            )
            .leftJoin(brandTable, eq(furnitureTable.brandId, brandTable.id))
            .leftJoin(retailerTable, eq(skuTable.retailerId, retailerTable.id))
            .where(and(...conditions));
    }

    /**
     * Get a specific shopping list item with related SKU and furniture data.
     * @param userId - ID of the user who owns the shopping list item.
     * @param id - ID of the shopping list item to retrieve.
     * @returns The shopping list item with related SKU and furniture data.
     * @throws {ShoppingListError} If the item is not found.
     */
    async getShoppingListItem(userId: string, id: string) {
        const res = await db
            .select({
                id: shoppingListItemTable.id,
                status: shoppingListItemTable.status,
                quantity: shoppingListItemTable.quantity,
                furnitureName: furnitureTable.name,
                brandName: brandTable.name,
                skuPrice: skuTable.price,
                skuName: skuTable.name,
                retailerName: retailerTable.name,
                retailerPageUrl: skuTable.retailerPageUrl,
            })
            .from(shoppingListItemTable)
            .leftJoin(skuTable, eq(shoppingListItemTable.skuId, skuTable.id))
            .leftJoin(
                furnitureTable,
                eq(skuTable.furnitureId, furnitureTable.id),
            )
            .leftJoin(brandTable, eq(furnitureTable.brandId, brandTable.id))
            .leftJoin(retailerTable, eq(skuTable.retailerId, retailerTable.id))
            .where(
                and(
                    eq(shoppingListItemTable.id, id),
                    eq(shoppingListItemTable.userId, userId),
                ),
            )
            .limit(1);

        if (res.length === 0) {
            throw new ShoppingListError("Shopping list item not found");
        }
        return res[0];
    }

    /**
     * Add an item to the user's shopping list.
     * If the user already has a pending item with the same skuId, increments its quantity by 1.
     * Otherwise inserts a new item with quantity 1 and status "pending".
     * @param userId - ID of the user who owns the shopping list.
     * @param input - Data for the new shopping list item (currently only skuId).
     * @returns The added or updated shopping list item.
     */
    async addToShoppingList(
        userId: string,
        input: AddToShoppingListInput,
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
            return res[0];
        }

        const res = await db
            .insert(shoppingListItemTable)
            .values({ userId, ...input, quantity: 1, status: "pending" })
            .returning();
        return res[0];
    }

    /**
     * Remove an item from the user's shopping list.
     * Deletes the item with the given id that belongs to the user.
     * @param userId - ID of the user who owns the shopping list item.
     * @param id - ID of the shopping list item to remove.
     * @throws {ShoppingListError} If the item is not found.
     */
    async removeFromShoppingList(userId: string, id: string): Promise<void> {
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
            throw new ShoppingListError("Shopping list item not found");
        }
    }

    /**
     * Update the status of a shopping list item.
     * Allows changing the status (e.g. from "pending" to "bought").
     * @param userId - ID of the user who owns the shopping list item.
     * @param id - ID of the shopping list item to update.
     * @param input - Data to update (currently only status).
     * @returns The updated shopping list item.
     * @throws {ShoppingListError} If the item is not found.
     */
    async updateShoppingListItem(
        userId: string,
        id: string,
        input: UpdateShoppingListItemInput,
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
            throw new ShoppingListError("Shopping list item not found");
        }
        return res[0];
    }

    /**
     * Increment the quantity of a shopping list item by 1.
     * @param userId - ID of the user who owns the shopping list item.
     * @param id - ID of the shopping list item to increment.
     * @returns The updated shopping list item with the new quantity.
     * @throws {ShoppingListError} If the item is not found.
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
            throw new ShoppingListError(
                "Shopping list item not found or is already marked as bought",
            );
        }
        return res[0];
    }

    /**
     * Decrement the quantity of a shopping list item by 1.
     * If quantity reaches 0, the item is deleted.
     * @param userId - ID of the user who owns the shopping list item.
     * @param id - ID of the shopping list item to decrement.
     * @returns The updated shopping list item with the new quantity, or null if the item was deleted.
     * @throws {ShoppingListError} If the item is not found.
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
            throw new ShoppingListError(
                "Shopping list item not found or is already marked as bought",
            );
        }

        if (existing.quantity <= 1) {
            await db
                .delete(shoppingListItemTable)
                .where(eq(shoppingListItemTable.id, id));
            return null;
        }

        const res = await db
            .update(shoppingListItemTable)
            .set({ quantity: sql`${shoppingListItemTable.quantity} - 1` })
            .where(eq(shoppingListItemTable.id, id))
            .returning();
        return res[0];
    }
}
