import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import * as v from "valibot";
import { WishListError } from "./wishListError.js";
import { WishListService } from "./wishListService.js";

const wishListService = new WishListService();

const addToWishListSchema = v.object({
    skuId: v.pipe(v.string(), v.uuid()),
});

const updateWishListItemSchema = v.object({
    status: v.picklist(["pending", "bought"]),
});

const wishListRoute = new Hono()
    /**
     * GET /api/wishlist
     * Get all wish list items for the authenticated user, with optional status filter.
     * Query: { status?: string }
     * Response: { items: shopping_list_item[] with furniture details }
     */
    .get("/", async (c) => {
        const userId = c.get("jwtPayload").id;
        const status = c.req.query("status");

        try {
            const items = await wishListService.getWishList(userId, status);
            return c.json({ items });
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * POST /api/wishlist
     * Add a new item to the authenticated user's wish list.
     * Body: { skuId: string }
     * Response: { item: shopping_list_item }
     */
    .post("/", sValidator("json", addToWishListSchema), async (c) => {
        const userId = c.get("jwtPayload").id;
        const body = c.req.valid("json");

        try {
            const item = await wishListService.addToWishList(userId, body);
            return c.json({ item }, 201);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * GET /api/wishlist/:id
     * Get a specific wish list item with its furniture details.
     * Response: { item: shopping_list_item with furniture details }
     */
    .get("/:id", async (c) => {
        const userId = c.get("jwtPayload").id;
        const id = c.req.param("id");

        try {
            const item = await wishListService.getWishListItem(userId, id);
            return c.json({ item });
        } catch (e: any) {
            if (e instanceof WishListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * DELETE /api/wishlist/:id
     * Remove an item from the authenticated user's wish list.
     * Response: { message: string }
     */
    .delete("/:id", async (c) => {
        const userId = c.get("jwtPayload").id;
        const id = c.req.param("id");

        try {
            await wishListService.removeFromWishList(userId, id);
            return c.json({ message: "Item removed from wish list" });
        } catch (e: any) {
            if (e instanceof WishListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * PATCH /api/wishlist/:id
     * Update the status of a wish list item.
     * Body: { status: string }
     * Response: { item: shopping_list_item }
     */
    .patch("/:id", sValidator("json", updateWishListItemSchema), async (c) => {
        const userId = c.get("jwtPayload").id;
        const id = c.req.param("id");
        const body = c.req.valid("json");

        try {
            const item = await wishListService.updateWishListItem(userId, id, body);
            return c.json({ item });
        } catch (e: any) {
            if (e instanceof WishListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * POST /api/wishlist/:id/increment
     * Increment the quantity of a wish list item by 1.
     * Response: { item: shopping_list_item }
     */
    .post("/:id/increment", async (c) => {
        const userId = c.get("jwtPayload").id;
        const id = c.req.param("id");

        try {
            const item = await wishListService.incrementQuantity(userId, id);
            return c.json({ item });
        } catch (e: any) {
            if (e instanceof WishListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * POST /api/wishlist/:id/decrement
     * Decrement the quantity of a wish list item by 1.
     * If quantity reaches 0, the item is deleted and null is returned.
     * Response: { item: shopping_list_item | null }
     */
    .post("/:id/decrement", async (c) => {
        const userId = c.get("jwtPayload").id;
        const id = c.req.param("id");

        try {
            const item = await wishListService.decrementQuantity(userId, id);
            return c.json({ item });
        } catch (e: any) {
            if (e instanceof WishListError) {
                return c.json({ error: e.message }, 404);
            }
            return c.json({ error: e.message }, 500);
        }
    });

export default wishListRoute;
