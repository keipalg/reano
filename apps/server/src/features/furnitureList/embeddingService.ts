import { openai } from "../../util/openai.js";
import { EmbeddingError } from "./embeddingError.js";

/**
 * Convert a hex color code to a descriptive color name using HSL buckets.
 * e.g. "#c4a882" → "warm beige", "#1a2f4a" → "navy"
 */
export function hexToColorName(hex: string): string {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return hex;

    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (l > 0.5 ? 2 - max - min : max + min);

    // Achromatic neutrals
    if (s < 0.1) {
        if (l < 0.12) return "black";
        if (l < 0.32) return "charcoal";
        if (l < 0.55) return "grey";
        if (l < 0.82) return "light grey";
        return "white";
    }

    // Hue in degrees [0, 360)
    let h = 0;
    if (d > 0) {
        if (max === r) h = ((g - b) / d % 6) * 60;
        else if (max === g) h = ((b - r) / d + 2) * 60;
        else h = ((r - g) / d + 4) * 60;
        if (h < 0) h += 360;
    }

    // Warm neutrals (low saturation, warm hue)
    if (s < 0.3 && h >= 15 && h < 55) {
        if (l < 0.25) return "dark brown";
        if (l < 0.45) return "brown";
        if (l < 0.65) return "warm beige";
        return "cream";
    }

    const lp = l > 0.70 ? "light " : l < 0.28 ? "dark " : "";
    if (h < 15 || h >= 345) return l < 0.38 ? "burgundy" : `${lp}red`.trim();
    if (h < 30) return s > 0.55 ? `${lp}orange`.trim() : "terracotta";
    if (h < 50) return s > 0.55 ? `${lp}orange`.trim() : (l < 0.45 ? "brown" : "tan");
    if (h < 65) return l < 0.45 ? "mustard" : `${lp}yellow`.trim();
    if (h < 85) return l < 0.4 ? "olive" : `${lp}yellow-green`.trim();
    if (h < 150) return l < 0.32 ? "forest green" : `${lp}green`.trim();
    if (h < 170) return `${lp}teal`.trim();
    if (h < 200) return l > 0.55 ? "sky blue" : `${lp}teal`.trim();
    if (h < 255) return l < 0.3 ? "navy" : `${lp}blue`.trim();
    if (h < 280) return l < 0.3 ? "dark purple" : `${lp}purple`.trim();
    if (h < 320) return l > 0.65 ? "blush" : `${lp}pink`.trim();
    if (h < 345) return l < 0.4 ? "mauve" : "blush";
    return "red";
}

/**
 * Normalize a color value to a descriptive name.
 * Converts hex codes (e.g. "#c4a882") to names; passes through text values unchanged.
 */
export function normalizeColor(color: string): string {
    return color.trim().startsWith("#") ? hexToColorName(color.trim()) : color;
}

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
    dominantColorName: string | null;
    colorNames: string[];
}

/**
 * Build a structured plain-text description of a SKU for embedding generation
 * @param data - Joined SKU data including furniture, category, and brand info
 */
export function buildSkuDescription(data: SkuEmbeddingInput): string {
    const parts = [];

    if (data.styleTags && data.styleTags.length > 0) parts.push(`Style: ${data.styleTags.join(", ")}`);
    parts.push(data.skuName);
    if (data.brandName) parts.push(`Brand: ${data.brandName}`);
    if (data.color) parts.push(`Color: ${normalizeColor(data.color)}`);
    parts.push(`Description: ${data.description}`);

    return parts.join("\n");
}

/**
 * Build a structured plain-text description of a vision board for embedding generation
 * @param data - Aggregated vision board data including style, keywords, colors, and room types
 */
export function buildVisionBoardDescription(data: VisionBoardEmbeddingInput): string {
    const parts = [];

    parts.push(`Description: ${data.description}`);
    parts.push(`Title: ${data.title}`);
    if (data.keywords.length > 0) parts.push(`Keywords: ${data.keywords.join(", ")}`);
    if (data.dominantColorName) parts.push(`Dominant color: ${data.dominantColorName}`);
    if (data.colorNames.length > 0) parts.push(`Colors: ${data.colorNames.join(", ")}`);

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
