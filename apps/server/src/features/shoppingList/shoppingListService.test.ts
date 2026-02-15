import { beforeEach, describe, expect, it, vi } from "vitest";
import { ShoppingListError } from "./shoppingListError.js";
import { ShoppingListService } from "./shoppingListService.js";

// ======== Mocks ========================================================

vi.mock("../../util/dbClient.js", () => {
    const mockReturningInsert = vi.fn();
    const mockReturningUpdate = vi.fn();
    const mockReturningDelete = vi.fn();
    const mockFindFirst = vi.fn();
    const mockWhere = vi.fn();
    const mockLimit = vi.fn();

    return {
        db: {
            insert: vi.fn(() => ({
                values: vi.fn(() => ({ returning: mockReturningInsert })),
            })),
            update: vi.fn(() => ({
                set: vi.fn(() => ({
                    where: vi.fn(() => ({ returning: mockReturningUpdate })),
                })),
            })),
            delete: vi.fn(() => ({
                where: vi.fn(() => ({ returning: mockReturningDelete })),
            })),
            select: vi.fn(() => ({
                from: vi.fn(() => ({
                    leftJoin: vi.fn().mockReturnThis(),
                    where: mockWhere,
                })),
            })),
            query: {
                shoppingListItemTable: {
                    findFirst: mockFindFirst,
                },
            },
            __mocks: {
                mockReturningInsert,
                mockReturningUpdate,
                mockReturningDelete,
                mockFindFirst,
                mockWhere,
                mockLimit,
            },
        },
    };
});

// ======== Fixtures ========================================================

const FAKE_USER_ID = "00000000-0000-0000-0000-000000000001";
const FAKE_ITEM_ID = "00000000-0000-0000-0000-000000000002";
const FAKE_SKU_ID = "00000000-0000-0000-0000-000000000003";

const FAKE_ITEM = {
    id: FAKE_ITEM_ID,
    userId: FAKE_USER_ID,
    skuId: FAKE_SKU_ID,
    quantity: 2,
    status: "pending",
    addedAt: new Date("2024-01-01"),
    purchasedAt: null,
    fbPrice: null,
};

async function getDbMocks() {
    const { db } = await import("../../util/dbClient.js");
    return (db as any).__mocks as {
        mockReturningInsert: ReturnType<typeof vi.fn>;
        mockReturningUpdate: ReturnType<typeof vi.fn>;
        mockReturningDelete: ReturnType<typeof vi.fn>;
        mockFindFirst: ReturnType<typeof vi.fn>;
        mockWhere: ReturnType<typeof vi.fn>;
        mockLimit: ReturnType<typeof vi.fn>;
    };
}

// ========================================================================

describe("ShoppingListService", () => {
    let service: ShoppingListService;

    beforeEach(() => {
        vi.clearAllMocks();
        service = new ShoppingListService();
    });

    describe("getShoppingList", () => {
        it("returns items for the user", async () => {
            const { mockWhere } = await getDbMocks();
            mockWhere.mockResolvedValue([FAKE_ITEM]);

            const result = await service.getShoppingList(FAKE_USER_ID);

            expect(result).toEqual([FAKE_ITEM]);
        });

        it("returns empty array when user has no items", async () => {
            const { mockWhere } = await getDbMocks();
            mockWhere.mockResolvedValue([]);

            const result = await service.getShoppingList(FAKE_USER_ID);

            expect(result).toEqual([]);
        });
    });

    describe("getShoppingListItem", () => {
        it("returns the item when found", async () => {
            const { db } = await import("../../util/dbClient.js");
            vi.mocked(db.select).mockReturnValue({
                from: vi.fn(() => ({
                    leftJoin: vi.fn().mockReturnThis(),
                    where: vi.fn(() => ({
                        limit: vi.fn().mockResolvedValue([FAKE_ITEM]),
                    })),
                })),
            } as any);

            const result = await service.getShoppingListItem(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
            );

            expect(result).toEqual(FAKE_ITEM);
        });

        it("throws ShoppingListError when not found", async () => {
            const { db } = await import("../../util/dbClient.js");
            vi.mocked(db.select).mockReturnValue({
                from: vi.fn(() => ({
                    leftJoin: vi.fn().mockReturnThis(),
                    where: vi.fn(() => ({
                        limit: vi.fn().mockResolvedValue([]),
                    })),
                })),
            } as any);

            await expect(
                service.getShoppingListItem(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(ShoppingListError);
        });
    });

    describe("addToShoppingList", () => {
        it("inserts a new item when no pending item exists for the sku", async () => {
            const { mockFindFirst, mockReturningInsert } = await getDbMocks();
            mockFindFirst.mockResolvedValue(undefined);
            mockReturningInsert.mockResolvedValue([FAKE_ITEM]);

            const result = await service.addToShoppingList(FAKE_USER_ID, {
                skuId: FAKE_SKU_ID,
            });

            expect(result).toEqual(FAKE_ITEM);
            const { db } = await import("../../util/dbClient.js");
            expect(db.insert).toHaveBeenCalled();
        });

        it("increments quantity when a pending item with same sku already exists", async () => {
            const { mockFindFirst, mockReturningUpdate } = await getDbMocks();
            mockFindFirst.mockResolvedValue(FAKE_ITEM);
            mockReturningUpdate.mockResolvedValue([
                { ...FAKE_ITEM, quantity: 3 },
            ]);

            const result = await service.addToShoppingList(FAKE_USER_ID, {
                skuId: FAKE_SKU_ID,
            });

            expect(result.quantity).toBe(3);
            const { db } = await import("../../util/dbClient.js");
            expect(db.update).toHaveBeenCalled();
            expect(db.insert).not.toHaveBeenCalled();
        });
    });

    describe("removeFromShoppingList", () => {
        it("resolves when the item is deleted", async () => {
            const { mockReturningDelete } = await getDbMocks();
            mockReturningDelete.mockResolvedValue([{ id: FAKE_ITEM_ID }]);

            await expect(
                service.removeFromShoppingList(FAKE_USER_ID, FAKE_ITEM_ID),
            ).resolves.toBeUndefined();
        });

        it("throws ShoppingListError when item is not found", async () => {
            const { mockReturningDelete } = await getDbMocks();
            mockReturningDelete.mockResolvedValue([]);

            await expect(
                service.removeFromShoppingList(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(ShoppingListError);
        });
    });

    describe("updateShoppingListItem", () => {
        it("returns the updated item with new status", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([
                { ...FAKE_ITEM, status: "bought" },
            ]);

            const result = await service.updateShoppingListItem(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
                { status: "bought" },
            );

            expect(result.status).toBe("bought");
        });

        it("throws ShoppingListError when item is not found", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([]);

            await expect(
                service.updateShoppingListItem(FAKE_USER_ID, FAKE_ITEM_ID, {
                    status: "bought",
                }),
            ).rejects.toThrow(ShoppingListError);
        });
    });

    describe("incrementQuantity", () => {
        it("returns the item with incremented quantity", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([
                { ...FAKE_ITEM, quantity: 3 },
            ]);

            const result = await service.incrementQuantity(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
            );

            expect(result.quantity).toBe(3);
        });

        it("throws ShoppingListError when item is not found or is bought", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([]);

            await expect(
                service.incrementQuantity(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(ShoppingListError);
        });
    });

    describe("decrementQuantity", () => {
        it("returns item with decremented quantity when quantity > 1", async () => {
            const { mockFindFirst, mockReturningUpdate } = await getDbMocks();
            mockFindFirst.mockResolvedValue(FAKE_ITEM); // quantity: 2
            mockReturningUpdate.mockResolvedValue([
                { ...FAKE_ITEM, quantity: 1 },
            ]);

            const result = await service.decrementQuantity(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
            );

            expect(result?.quantity).toBe(1);
        });

        it("deletes the item and returns null when quantity is 1", async () => {
            const { mockFindFirst, mockReturningDelete } = await getDbMocks();
            mockFindFirst.mockResolvedValue({ ...FAKE_ITEM, quantity: 1 });
            mockReturningDelete.mockResolvedValue([{ id: FAKE_ITEM_ID }]);

            const result = await service.decrementQuantity(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
            );

            expect(result).toBeNull();
            const { db } = await import("../../util/dbClient.js");
            expect(db.delete).toHaveBeenCalled();
        });

        it("throws ShoppingListError when item is not found or is bought", async () => {
            const { mockFindFirst } = await getDbMocks();
            mockFindFirst.mockResolvedValue(undefined);

            await expect(
                service.decrementQuantity(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(ShoppingListError);
        });
    });
});
