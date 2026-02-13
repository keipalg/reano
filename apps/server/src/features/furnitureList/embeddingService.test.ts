import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    buildSkuDescription,
    buildVisionBoardDescription,
    generateEmbedding,
    generateEmbeddingBatch,
    cosineSimilarity,
} from "./embeddingService.js";

vi.mock("openai", () => {
    const mockCreate = vi.fn();
    return {
        default: class {
            embeddings = { create: mockCreate };
        },
        mockCreate,
    };
});

// Access the shared mock function
const { mockCreate } = await import("openai") as unknown as { mockCreate: ReturnType<typeof vi.fn> };

describe("embeddingService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("buildSkuDescription", () => {
        it("builds full description with all fields", () => {
            const result = buildSkuDescription({
                skuName: "Modern Sofa",
                brandName: "IKEA",
                styleTags: ["modern", "minimalist"],
                color: "grey",
                description: "A comfortable modern sofa",
            });

            expect(result).toBe(
                "Modern Sofa\n" +
                "Brand: IKEA\n" +
                "Style: modern, minimalist\n" +
                "Color: grey\n" +
                "Description: A comfortable modern sofa",
            );
        });

        it("omits null fields from description", () => {
            const result = buildSkuDescription({
                skuName: "Basic Chair",
                brandName: null,
                styleTags: null,
                color: null,
                description: "A simple chair",
            });

            expect(result).toBe(
                "Basic Chair\n" +
                "Description: A simple chair",
            );
        });

        it("omits empty style tags", () => {
            const result = buildSkuDescription({
                skuName: "Desk",
                brandName: null,
                styleTags: [],
                color: "white",
                description: "A white desk",
            });

            expect(result).not.toContain("Style:");
            expect(result).toContain("Color: white");
        });
    });

    describe("buildVisionBoardDescription", () => {
        it("builds full description with all fields", () => {
            const result = buildVisionBoardDescription({
                title: "My Living Room",
                description: "Cozy and modern living space",
                styleName: "Scandinavian",
                keywords: ["cozy", "warm", "natural"],
                colorHexCodes: ["#FFFFFF", "#8B7355"],
            });

            expect(result).toBe(
                "Interior Design Style: Scandinavian\n" +
                "Title: My Living Room\n" +
                "Keywords: cozy, warm, natural\n" +
                "Colors: #FFFFFF, #8B7355\n" +
                "Description: Cozy and modern living space",
            );
        });

        it("omits empty arrays from description", () => {
            const result = buildVisionBoardDescription({
                title: "Minimal Board",
                description: "Simple design",
                styleName: "Modern",
                keywords: [],
                colorHexCodes: [],
            });

            expect(result).toBe(
                "Interior Design Style: Modern\n" +
                "Title: Minimal Board\n" +
                "Description: Simple design",
            );
        });
    });

    describe("generateEmbedding", () => {
        it("calls OpenAI API and returns embedding vector", async () => {
            const fakeEmbedding = [0.1, 0.2, 0.3];
            mockCreate.mockResolvedValue({
                data: [{ embedding: fakeEmbedding }],
            });

            const result = await generateEmbedding("test text");

            expect(result).toEqual(fakeEmbedding);
            expect(mockCreate).toHaveBeenCalledWith({
                model: "text-embedding-3-small",
                input: "test text",
                encoding_format: "float",
            });
        });
    });

    describe("generateEmbeddingBatch", () => {
        it("calls OpenAI API with multiple inputs and returns embeddings in order", async () => {
            const fakeEmbeddings = [[0.1, 0.2], [0.3, 0.4]];
            mockCreate.mockResolvedValue({
                data: [
                    { embedding: fakeEmbeddings[0] },
                    { embedding: fakeEmbeddings[1] },
                ],
            });

            const result = await generateEmbeddingBatch(["text1", "text2"]);

            expect(result).toEqual(fakeEmbeddings);
            expect(mockCreate).toHaveBeenCalledWith({
                model: "text-embedding-3-small",
                input: ["text1", "text2"],
                encoding_format: "float",
            });
        });
    });

    describe("cosineSimilarity", () => {
        it("returns 1 for identical vectors", () => {
            const vec = [1, 2, 3];
            expect(cosineSimilarity(vec, vec)).toBeCloseTo(1.0);
        });

        it("returns 0 for orthogonal vectors", () => {
            const vecA = [1, 0];
            const vecB = [0, 1];
            expect(cosineSimilarity(vecA, vecB)).toBeCloseTo(0.0);
        });

        it("returns -1 for opposite vectors", () => {
            const vecA = [1, 0];
            const vecB = [-1, 0];
            expect(cosineSimilarity(vecA, vecB)).toBeCloseTo(-1.0);
        });

        it("returns 0 when either vector is zero", () => {
            const zero = [0, 0, 0];
            const vec = [1, 2, 3];
            expect(cosineSimilarity(zero, vec)).toBe(0);
            expect(cosineSimilarity(vec, zero)).toBe(0);
        });

        it("computes correct similarity for non-trivial vectors", () => {
            const vecA = [1, 2, 3];
            const vecB = [4, 5, 6];
            // dot = 4+10+18 = 32, normA = sqrt(14), normB = sqrt(77)
            const expected = 32 / (Math.sqrt(14) * Math.sqrt(77));
            expect(cosineSimilarity(vecA, vecB)).toBeCloseTo(expected);
        });
    });
});
