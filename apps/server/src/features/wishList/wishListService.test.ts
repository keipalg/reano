import { beforeEach, describe, expect, it, vi } from "vitest";
import { WishListError } from "./wishListError.js";
import { WishListService } from "./wishListService.js";

// ======== Mocks ========================================================

const mockGetSignedUrl = vi.fn();

vi.mock("@reano/storage", () => ({
    createStorage: vi.fn(() => ({
        getSignedUrl: mockGetSignedUrl,
    })),
}));

vi.mock("../../util/dbClient.js", () => {
    const mockReturningInsert = vi.fn();
    const mockReturningUpdate = vi.fn();
    const mockReturningDelete = vi.fn();
    const mockFindFirst = vi.fn();
    const mockOrderBy = vi.fn();
    const mockWhere = vi.fn(() => ({ orderBy: mockOrderBy }));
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
            selectDistinctOn: vi.fn(() => ({
                from: vi.fn(() => ({
                    orderBy: vi.fn(() => ({
                        as: vi.fn(() => ({})),
                    })),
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
                mockOrderBy,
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
const FAKE_IMAGE_PATH = "images/furniture/abc123.jpg";
const FAKE_SIGNED_URL = "https://s3.amazonaws.com/bucket/signed-url";

// Raw ShoppingListItem — returned by mutation methods (insert/update/delete)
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

// Full wish list item — returned by getWishList / getWishListItem
const FAKE_WISH_LIST_ITEM = {
    id: FAKE_ITEM_ID,
    status: "pending",
    quantity: 2,
    furnitureName: "Test Chair",
    skuPrice: "199.99",
    skuName: "Standard",
    retailerName: "IKEA",
    retailerPageUrl: "https://ikea.com/product",
    imageUrl: null as string | null,
};

async function getDbMocks() {
    const { db } = await import("../../util/dbClient.js");
    return (db as any).__mocks as {
        mockReturningInsert: ReturnType<typeof vi.fn>;
        mockReturningUpdate: ReturnType<typeof vi.fn>;
        mockReturningDelete: ReturnType<typeof vi.fn>;
        mockFindFirst: ReturnType<typeof vi.fn>;
        mockOrderBy: ReturnType<typeof vi.fn>;
        mockWhere: ReturnType<typeof vi.fn>;
        mockLimit: ReturnType<typeof vi.fn>;
    };
}

// ========================================================================

describe("WishListService", () => {
    let service: WishListService;

    beforeEach(() => {
        vi.clearAllMocks();
        process.env.S3_BUCKET = "test-bucket";
        process.env.S3_REGION = "us-east-1";
        service = new WishListService();
    });

    describe("getWishList", () => {
        it("returns items with imageUrl null when no image path exists", async () => {
            const { mockOrderBy } = await getDbMocks();
            mockOrderBy.mockResolvedValue([FAKE_WISH_LIST_ITEM]);

            const result = await service.getWishList(FAKE_USER_ID);

            expect(result).toEqual([{ ...FAKE_WISH_LIST_ITEM, imageUrl: null }]);
        });

        it("returns empty array when user has no items", async () => {
            const { mockOrderBy } = await getDbMocks();
            mockOrderBy.mockResolvedValue([]);

            const result = await service.getWishList(FAKE_USER_ID);

            expect(result).toEqual([]);
        });

        it("signs imageUrl when an image path is present", async () => {
            const { mockOrderBy } = await getDbMocks();
            mockOrderBy.mockResolvedValue([
                { ...FAKE_WISH_LIST_ITEM, imageUrl: FAKE_IMAGE_PATH },
            ]);
            mockGetSignedUrl.mockResolvedValue(FAKE_SIGNED_URL);

            const result = await service.getWishList(FAKE_USER_ID);

            expect(result[0].imageUrl).toBe(FAKE_SIGNED_URL);
        });

    });

    describe("getWishListItem", () => {
        it("returns the item when found", async () => {
            const { db } = await import("../../util/dbClient.js");
            vi.mocked(db.select).mockReturnValue({
                from: vi.fn(() => ({
                    leftJoin: vi.fn().mockReturnThis(),
                    where: vi.fn(() => ({
                        limit: vi.fn().mockResolvedValue([FAKE_WISH_LIST_ITEM]),
                    })),
                })),
            } as any);

            const result = await service.getWishListItem(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
            );

            expect(result).toEqual({ ...FAKE_WISH_LIST_ITEM, imageUrl: null });
        });


        it("throws WishListError when not found", async () => {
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
                service.getWishListItem(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(WishListError);
        });
    });

    describe("addToWishList", () => {
        it("inserts a new item when no pending item exists for the sku", async () => {
            const { mockFindFirst, mockReturningInsert } = await getDbMocks();
            mockFindFirst.mockResolvedValue(undefined);
            mockReturningInsert.mockResolvedValue([FAKE_ITEM]);

            const result = await service.addToWishList(FAKE_USER_ID, {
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

            const result = await service.addToWishList(FAKE_USER_ID, {
                skuId: FAKE_SKU_ID,
            });

            expect(result.quantity).toBe(3);
            const { db } = await import("../../util/dbClient.js");
            expect(db.update).toHaveBeenCalled();
            expect(db.insert).not.toHaveBeenCalled();
        });
    });

    describe("removeFromWishList", () => {
        it("resolves when the item is deleted", async () => {
            const { mockReturningDelete } = await getDbMocks();
            mockReturningDelete.mockResolvedValue([{ id: FAKE_ITEM_ID }]);

            await expect(
                service.removeFromWishList(FAKE_USER_ID, FAKE_ITEM_ID),
            ).resolves.toBeUndefined();
        });

        it("throws WishListError when item is not found", async () => {
            const { mockReturningDelete } = await getDbMocks();
            mockReturningDelete.mockResolvedValue([]);

            await expect(
                service.removeFromWishList(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(WishListError);
        });
    });

    describe("updateWishListItem", () => {
        it("returns the updated item with new status", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([
                { ...FAKE_ITEM, status: "bought" },
            ]);

            const result = await service.updateWishListItem(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
                { status: "bought" },
            );

            expect(result.status).toBe("bought");
        });

        it("throws WishListError when item is not found", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([]);

            await expect(
                service.updateWishListItem(FAKE_USER_ID, FAKE_ITEM_ID, {
                    status: "bought",
                }),
            ).rejects.toThrow(WishListError);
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

        it("throws WishListError when item is not found or is bought", async () => {
            const { mockReturningUpdate } = await getDbMocks();
            mockReturningUpdate.mockResolvedValue([]);

            await expect(
                service.incrementQuantity(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(WishListError);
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
            const { mockFindFirst } = await getDbMocks();
            mockFindFirst.mockResolvedValue({ ...FAKE_ITEM, quantity: 1 });

            const result = await service.decrementQuantity(
                FAKE_USER_ID,
                FAKE_ITEM_ID,
            );

            expect(result).toBeNull();
            const { db } = await import("../../util/dbClient.js");
            expect(db.delete).toHaveBeenCalled();
        });

        it("throws WishListError when item is not found or is bought", async () => {
            const { mockFindFirst } = await getDbMocks();
            mockFindFirst.mockResolvedValue(undefined);

            await expect(
                service.decrementQuantity(FAKE_USER_ID, FAKE_ITEM_ID),
            ).rejects.toThrow(WishListError);
        });
    });
});
