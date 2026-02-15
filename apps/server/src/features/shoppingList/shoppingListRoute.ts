import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import * as v from "valibot";
import { ShoppingListError } from "./shoppingListError.js";
import { ShoppingListService } from "./shoppingListService.js";

const shoppingListRoute = new Hono();
const shoppingListService = new ShoppingListService();

const addToShoppingListSchema = v.object({
    skuId: v.pipe(v.string(), v.uuid()),
});

const updateShoppingListItemSchema = v.object({
    status: v.picklist(["pending", "bought"]),
});

/**
 * GET /api/shopping-list
 * Get all shopping list items for the authenticated user, with optional status filter.
 * Query: { status?: string }
 * Response: { items: shopping_list_item[] with furniture details }
 */
shoppingListRoute.get("/", async (c) => {
    const userId = c.get("jwtPayload").id;
    const status = c.req.query("status");

    try {
        const items = await shoppingListService.getShoppingList(userId, status);
        return c.json({ items });
    } catch (e: any) {
        return c.json({ error: e.message }, 500);
    }
});

/**
 * POST /api/shopping-list
 * Add a new item to the authenticated user's shopping list.
 * Body: { skuId: string }
 * Response: { item: shopping_list_item }
 */
shoppingListRoute.post(
    "/",
    sValidator("json", addToShoppingListSchema),
    async (c) => {
        const userId = c.get("jwtPayload").id;
        const body = c.req.valid("json");

        try {
            const item = await shoppingListService.addToShoppingList(userId, body);
            return c.json({ item }, 201);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    },
);

/**
 * GET /api/shopping-list/:id
 * Get a specific shopping list item with its furniture details.
 * Response: { item: shopping_list_item with furniture details }
 */
shoppingListRoute.get("/:id", async (c) => {
    const userId = c.get("jwtPayload").id;
    const id = c.req.param("id");

    try {
        const item = await shoppingListService.getShoppingListItem(userId, id);
        return c.json({ item });
    } catch (e: any) {
        if (e instanceof ShoppingListError) {
            return c.json({ error: e.message }, 404);
        }
        return c.json({ error: e.message }, 500);
    }
});

/**
 * DELETE /api/shopping-list/:id
 * Remove an item from the authenticated user's shopping list.
 * Response: { message: string }
 */
shoppingListRoute.delete("/:id", async (c) => {
    const userId = c.get("jwtPayload").id;
    const id = c.req.param("id");

    try {
        await shoppingListService.removeFromShoppingList(userId, id);
        return c.json({ message: "Item removed from shopping list" });
    } catch (e: any) {
        if (e instanceof ShoppingListError) {
            return c.json({ error: e.message }, 404);
        }
        return c.json({ error: e.message }, 500);
    }
});

/**
 * PATCH /api/shopping-list/:id
 * Update the status of a shopping list item.
 * Body: { status: string }
 * Response: { item: shopping_list_item }
 */
shoppingListRoute.patch(
    "/:id",
    sValidator("json", updateShoppingListItemSchema),
    async (c) => {
        const userId = c.get("jwtPayload").id;
        const id = c.req.param("id");
        const body = c.req.valid("json");

        try {
            const item = await shoppingListService.updateShoppingListItem(
                userId,
                id,
                body,
            );
            return c.json({ item });
        } catch (e: any) {
            if (e instanceof ShoppingListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    },
);

/**
 * POST /api/shopping-list/:id/increment
 * Increment the quantity of a shopping list item by 1.
 * Response: { item: shopping_list_item }
 */
shoppingListRoute.post("/:id/increment", async (c) => {
    const userId = c.get("jwtPayload").id;
    const id = c.req.param("id");

    try {
        const item = await shoppingListService.incrementQuantity(userId, id);
        return c.json({ item });
    } catch (e: any) {
        if (e instanceof ShoppingListError) {
            return c.json({ error: e.message }, 404);
        }
        return c.json({ error: e.message }, 500);
    }
});

/**
 * POST /api/shopping-list/:id/decrement
 * Decrement the quantity of a shopping list item by 1.
 * If quantity reaches 0, the item is deleted and null is returned.
 * Response: { item: shopping_list_item | null }
 */
shoppingListRoute.post("/:id/decrement", async (c) => {
    const userId = c.get("jwtPayload").id;
    const id = c.req.param("id");

    try {
        const item = await shoppingListService.decrementQuantity(userId, id);
        return c.json({ item });
    } catch (e: any) {
        if (e instanceof ShoppingListError) {
            return c.json({ error: e.message }, 404);
        }
        return c.json({ error: e.message }, 500);
    }
});

export default shoppingListRoute;