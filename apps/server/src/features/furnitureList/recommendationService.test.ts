import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecommendationService } from "./recommendationService.js";
import {
    generateEmbedding,
    generateEmbeddingBatch,
} from "./embeddingService.js";

vi.mock("./embeddingService.js", () => ({
    buildSkuDescription: vi.fn((data) => `${data.skuName} description`),
    buildVisionBoardDescription: vi.fn((data) => `${data.title} vb description`),
    generateEmbedding: vi.fn(),
    generateEmbeddingBatch: vi.fn(),
    cosineSimilarity: vi.fn(),
}));

// Import the mocked cosineSimilarity so we can control return values per test
const { cosineSimilarity: mockCosineSimilarity } = await import("./embeddingService.js") as unknown as {
    cosineSimilarity: ReturnType<typeof vi.fn>;
};

/**
 * Helper to create a mock DB with chainable query builder.
 * Each chain method returns the same chain object, and the final
 * call resolves to the provided result.
 */
function createMockDb(selectResult: unknown[] = []) {
    const chain = {
        select: vi.fn(),
        from: vi.fn(),
        leftJoin: vi.fn(),
        where: vi.fn(),
        update: vi.fn(),
        set: vi.fn(),
        insert: vi.fn(),
        values: vi.fn(),
        onConflictDoUpdate: vi.fn(),
    };

    // Each chain method returns the chain for fluent API
    chain.select.mockReturnValue(chain);
    chain.from.mockReturnValue(chain);
    chain.leftJoin.mockReturnValue(chain);
    chain.where.mockResolvedValue(selectResult);
    chain.update.mockReturnValue(chain);
    chain.set.mockReturnValue(chain);
    chain.insert.mockReturnValue(chain);
    chain.values.mockReturnValue(chain);
    chain.onConflictDoUpdate.mockResolvedValue(undefined);

    return chain;
}

describe("RecommendationService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("generateSkuEmbeddings", () => {
        it("returns 0 when all SKUs already have embeddings", async () => {
            const mockDb = createMockDb([]);
            const service = new RecommendationService(mockDb as never);

            const result = await service.generateSkuEmbeddings();

            expect(result).toEqual({ generated: 0 });
        });

        it("generates embeddings for SKUs without them", async () => {
            const skusToEmbed = [
                {
                    skuId: "sku-1",
                    skuName: "Chair A",
                    color: "red",
                    price: "100",
                    styleTags: ["modern"],
                    description: "A red chair",
                    categoryName: "Chair",
                    brandName: "BrandX",
                },
                {
                    skuId: "sku-2",
                    skuName: "Table B",
                    color: "brown",
                    price: "200",
                    styleTags: ["rustic"],
                    description: "A brown table",
                    categoryName: "Table",
                    brandName: "BrandY",
                },
            ];

            const fakeEmbeddings = [[0.1, 0.2], [0.3, 0.4]];
            vi.mocked(generateEmbeddingBatch).mockResolvedValue(fakeEmbeddings);

            // First .where() call returns the SKUs to embed (select query)
            // Subsequent .where() calls return undefined (update queries)
            const mockDb = createMockDb(skusToEmbed);
            let whereCallCount = 0;
            mockDb.where.mockImplementation(() => {
                whereCallCount++;
                if (whereCallCount === 1) return Promise.resolve(skusToEmbed);
                return Promise.resolve(undefined);
            });

            const service = new RecommendationService(mockDb as never);
            const result = await service.generateSkuEmbeddings();

            expect(result).toEqual({ generated: 2 });
            expect(vi.mocked(generateEmbeddingBatch)).toHaveBeenCalledTimes(1);
            // update called twice (once per SKU)
            expect(mockDb.update).toHaveBeenCalledTimes(2);
        });
    });

    describe("getRecommendations", () => {
        it("throws error when vision board is not found", async () => {
            const mockDb = createMockDb([]);
            const service = new RecommendationService(mockDb as never);

            await expect(
                service.getRecommendations("nonexistent-vb"),
            ).rejects.toThrow("Vision board nonexistent-vb not found");
        });

        it("returns empty array when no SKUs have embeddings", async () => {
            const vbRow = { title: "My Board", description: "A board", styleName: "Modern" };
            const fakeVbEmbedding = [0.5, 0.5];
            vi.mocked(generateEmbedding).mockResolvedValue(fakeVbEmbedding);

            // whereCallCount tracks: 1=vb query, 2=keywords, 3=colors, 4=roomTypes, 5=skus query
            let whereCallCount = 0;
            const mockDb = createMockDb();
            mockDb.where.mockImplementation(() => {
                whereCallCount++;
                if (whereCallCount === 1) return Promise.resolve([vbRow]);
                if (whereCallCount <= 4) return Promise.resolve([]);
                // SKU query returns empty
                return Promise.resolve([]);
            });

            const service = new RecommendationService(mockDb as never);
            const result = await service.getRecommendations("vb-1");

            expect(result).toEqual([]);
        });

        it("returns ranked recommendations sorted by similarity", async () => {
            const vbRow = { title: "My Board", description: "A board", styleName: "Modern" };
            const fakeVbEmbedding = [0.5, 0.5];
            vi.mocked(generateEmbedding).mockResolvedValue(fakeVbEmbedding);

            const skus = [
                { id: "sku-1", embedding: [0.1, 0.2] },
                { id: "sku-2", embedding: [0.8, 0.9] },
                { id: "sku-3", embedding: [0.4, 0.5] },
            ];

            // Mock cosine similarity to return predictable values
            mockCosineSimilarity
                .mockReturnValueOnce(0.7)  // sku-1
                .mockReturnValueOnce(0.95) // sku-2 (highest)
                .mockReturnValueOnce(0.8); // sku-3

            let whereCallCount = 0;
            const mockDb = createMockDb();
            mockDb.where.mockImplementation(() => {
                whereCallCount++;
                if (whereCallCount === 1) return Promise.resolve([vbRow]);
                if (whereCallCount <= 4) return Promise.resolve([]);
                // SKU query
                if (whereCallCount === 5) return Promise.resolve(skus);
                // Upsert calls
                return Promise.resolve(undefined);
            });
            mockDb.onConflictDoUpdate.mockResolvedValue(undefined);

            const service = new RecommendationService(mockDb as never);
            const result = await service.getRecommendations("vb-1");

            // Min 5 but only 3 SKUs, so all 3 returned
            expect(result).toHaveLength(3);
            // Sorted by similarity descending
            expect(result[0].skuId).toBe("sku-2");
            expect(result[1].skuId).toBe("sku-3");
            expect(result[2].skuId).toBe("sku-1");
        });

        it("upserts results into recommendation table", async () => {
            const vbRow = { title: "Board", description: "Desc", styleName: "Style" };
            vi.mocked(generateEmbedding).mockResolvedValue([0.5]);

            const skus = [
                { id: "sku-1", embedding: [0.1] },
            ];
            mockCosineSimilarity.mockReturnValue(0.85);

            let whereCallCount = 0;
            const mockDb = createMockDb();
            mockDb.where.mockImplementation(() => {
                whereCallCount++;
                if (whereCallCount === 1) return Promise.resolve([vbRow]);
                if (whereCallCount <= 4) return Promise.resolve([]);
                if (whereCallCount === 5) return Promise.resolve(skus);
                return Promise.resolve(undefined);
            });
            mockDb.onConflictDoUpdate.mockResolvedValue(undefined);

            const service = new RecommendationService(mockDb as never);
            await service.getRecommendations("vb-1");

            expect(mockDb.insert).toHaveBeenCalled();
            expect(mockDb.values).toHaveBeenCalledWith(
                expect.objectContaining({
                    visionBoardId: "vb-1",
                    skuId: "sku-1",
                    ranking: 0.85,
                }),
            );
        });
    });

    describe("getStoredRecommendations", () => {
        it("returns stored recommendations for a vision board", async () => {
            const storedResults = [
                { skuId: "sku-1", ranking: 0.95 },
                { skuId: "sku-2", ranking: 0.80 },
            ];
            const mockDb = createMockDb(storedResults);
            const service = new RecommendationService(mockDb as never);

            const result = await service.getStoredRecommendations("vb-1");

            expect(result).toEqual(storedResults);
            expect(mockDb.select).toHaveBeenCalled();
        });

        it("returns empty array when no recommendations exist", async () => {
            const mockDb = createMockDb([]);
            const service = new RecommendationService(mockDb as never);

            const result = await service.getStoredRecommendations("vb-1");

            expect(result).toEqual([]);
        });
    });
});
