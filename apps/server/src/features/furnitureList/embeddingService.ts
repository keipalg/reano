import { openai } from "../../util/openai.js";
import { EmbeddingError } from "./embeddingError.js";

const EMBEDDING_MODEL = "text-embedding-3-small";

/**
 * Joined data from sku, furniture, furniture_category, and brand tables
 */
export interface SkuEmbeddingInput {
    skuName: string;
    brandName: string | null;
    styleTags: string[] | null;
    color: string | null;
    description: string;
}

/**
 * Aggregated data from vision_board, vb_keyword, and vb_color tables
 */
export interface VisionBoardEmbeddingInput {
    title: string;
    description: string;
    keywords: string[];
    colorHexCodes: string[];
}

/**
 * Build a structured plain-text description of a SKU for embedding generation
 * @param data - Joined SKU data including furniture, category, and brand info
 */
export function buildSkuDescription(data: SkuEmbeddingInput): string {
    const parts = [data.skuName];

    if (data.brandName) parts.push(`Brand: ${data.brandName}`);
    if (data.styleTags && data.styleTags.length > 0) parts.push(`Style: ${data.styleTags.join(", ")}`);
    if (data.color) parts.push(`Color: ${data.color}`);
    parts.push(`Description: ${data.description}`);

    return parts.join("\n");
}

/**
 * Build a structured plain-text description of a vision board for embedding generation
 * @param data - Aggregated vision board data including style, keywords, colors, and room types
 */
export function buildVisionBoardDescription(data: VisionBoardEmbeddingInput): string {
    const parts = [];

    parts.push(`Title: ${data.title}`);
    if (data.keywords.length > 0) parts.push(`Keywords: ${data.keywords.join(", ")}`);
    if (data.colorHexCodes.length > 0) parts.push(`Colors: ${data.colorHexCodes.join(", ")}`);
    parts.push(`Description: ${data.description}`);

    return parts.join("\n");
}

/**
 * Generate an embedding vector for a single text string using OpenAI API
 * @param text - The text to embed
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    try {
        const response = await openai.embeddings.create({
            model: EMBEDDING_MODEL,
            input: text,
            encoding_format: "float",
        });
        return response.data[0].embedding;
    } catch (error: unknown) {
        console.error("Error generating embedding with OpenAI API:", error);
        throw new EmbeddingError("Failed to generate embedding with OpenAI API");
    }
}

/**
 * Generate embedding vectors for multiple texts in a single OpenAI API call
 * @param texts - Array of texts to embed
 */
export async function generateEmbeddingBatch(texts: string[]): Promise<number[][]> {
    try {
        const response = await openai.embeddings.create({
            model: EMBEDDING_MODEL,
            input: texts,
            encoding_format: "float",
        });
        // API returns embeddings in same order as input
        return response.data.map((d) => d.embedding);
    } catch (error: unknown) {
        console.error("Error generating batch embeddings with OpenAI API:", error);
        throw new EmbeddingError("Failed to generate batch embeddings with OpenAI API");
    }
}

/**
 * Compute cosine similarity between two embedding vectors.
 * Returns a value between -1 and 1, where 1 means identical direction.
 * @param vecA - First embedding vector
 * @param vecB - Second embedding vector
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) return 0;

    return dotProduct / (normA * normB);
}
