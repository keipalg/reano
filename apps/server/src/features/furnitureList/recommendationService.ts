import {
    type NeonDbTx,
    skuTable,
    furnitureTable,
    brandTable,
    vision_board,
    vb_keyword,
    vb_color,
    recommendationTable,
    eq,
    and,
    isNull,
    isNotNull,
} from "@reano/db";
import { RecommendationError } from "./recommendationError.js";
import {
    buildSkuDescription,
    buildVisionBoardDescription,
    generateEmbedding,
    generateEmbeddingBatch,
    cosineSimilarity,
    hexToColorName,
    type VisionBoardEmbeddingInput,
} from "./embeddingService.js";

const BATCH_SIZE = 100;

/**
 * Service for handling furniture recommendation using embeddings
 */
export class RecommendationService {
    constructor(private readonly db: NeonDbTx) {}

    /**
     * Generate and store embeddings for SKUs that don't have one yet.
     * Joins furniture, category, and brand tables to build text descriptions,
     * then calls OpenAI in batches and stores vectors in sku.embedding column.
     */
    async generateSkuEmbeddings(force = false): Promise<{ generated: number }> {
        // Query SKUs, optionally skipping those that already have embeddings
        const query = this.db
            .select({
                skuId: skuTable.id,
                skuName: skuTable.name,
                color: skuTable.color,
                styleTags: skuTable.styleTags,
                description: furnitureTable.description,
                brandName: brandTable.name,
            })
            .from(skuTable)
            .leftJoin(furnitureTable, eq(skuTable.furnitureId, furnitureTable.id))
            .leftJoin(brandTable, eq(furnitureTable.brandId, brandTable.id));
        const skusToEmbed = force ? await query : await query.where(isNull(skuTable.embedding));

        if (skusToEmbed.length === 0) {
            return { generated: 0 };
        }

        // Build text descriptions
        const descriptions = skusToEmbed.map((row) =>
            buildSkuDescription({
                skuName: row.skuName,
                brandName: row.brandName,
                styleTags: row.styleTags,
                color: row.color,
                description: row.description ?? "",
            }),
        );

        // Generate embeddings in batches
        let generated = 0;
        for (let i = 0; i < descriptions.length; i += BATCH_SIZE) {
            const batchDescriptions = descriptions.slice(i, i + BATCH_SIZE);
            const batchSkus = skusToEmbed.slice(i, i + BATCH_SIZE);
            const embeddings = await generateEmbeddingBatch(batchDescriptions);

            // Store each embedding
            for (let j = 0; j < batchSkus.length; j++) {
                await this.db
                    .update(skuTable)
                    .set({ embedding: embeddings[j] })
                    .where(eq(skuTable.id, batchSkus[j].skuId));
                generated++;
            }
        }

        return { generated };
    }

    /**
     * Generate recommendations for a vision board by comparing its embedding
     * against all SKU embeddings using cosine similarity.
     * Results are upserted into the recommendation table.
     * @param visionBoardId - UUID of the vision board to generate recommendations for
     */
    async getRecommendations(visionBoardId: string) {
        //Fetch vision board with related data
        const vbData = await this.fetchVisionBoardData(visionBoardId);
        if (!vbData) {
            throw new RecommendationError(`Vision board ${visionBoardId} not found`);
        }

        //Build text description and generate embedding
        const vbDescription = buildVisionBoardDescription(vbData);
        console.log("[RecommendationService] Embedding text for visionBoardId:", visionBoardId, "\n---\n" + vbDescription + "\n---");
        const vbEmbedding = await generateEmbedding(vbDescription);

        //Fetch all SKUs with embeddings
        const skus = await this.db
            .select({
                id: skuTable.id,
                embedding: skuTable.embedding,
            })
            .from(skuTable)
            .where(isNotNull(skuTable.embedding));

        if (skus.length === 0) {
            return [];
        }

        //Compute cosine similarity and rank
        const scored = skus
            .map((sku) => ({
                skuId: sku.id,
                similarity: cosineSimilarity(vbEmbedding, sku.embedding!),
            }))
            .sort((a, b) => b.similarity - a.similarity);

        //Take top 10
        const topN = Math.min(10, skus.length);
        const topResults = scored.slice(0, topN);

        // Replace recommendations: delete stale rows then bulk insert fresh top 10
        await this.db
            .delete(recommendationTable)
            .where(eq(recommendationTable.visionBoardId, visionBoardId));
        await this.db
            .insert(recommendationTable)
            .values(topResults.map((r) => ({
                visionBoardId,
                skuId: r.skuId,
                ranking: r.similarity,
            })));

        const mappedResults = topResults.map((r) => ({
            skuId: r.skuId,
            ranking: Math.round(r.similarity * 100),
            similarity: r.similarity,
        }));

        // TODO: Remove before production
        console.log(
            `[RecommendationService] visionBoardId=${visionBoardId} topN=${topN} results:`,
            mappedResults,
        );

        return mappedResults;
    }

    /**
     * Retrieve previously stored recommendations for a vision board
     * @param visionBoardId - UUID of the vision board
     */
    async getStoredRecommendations(visionBoardId: string) {
        return await this.db
            .select({
                skuId: recommendationTable.skuId,
                ranking: recommendationTable.ranking,
            })
            .from(recommendationTable)
            .where(eq(recommendationTable.visionBoardId, visionBoardId));
    }

    /**
     * Fetch vision board data from multiple tables (vision_board,
     * vb_keyword, vb_color) and assemble into a flat input
     * for building the embedding text description.
     * @param visionBoardId - UUID of the vision board
     */
    private async fetchVisionBoardData(
        visionBoardId: string,
    ): Promise<VisionBoardEmbeddingInput | null> {
        const vbRows = await this.db
            .select({
                title: vision_board.title,
                description: vision_board.description,
            })
            .from(vision_board)
            .where(eq(vision_board.id, visionBoardId));

        if (vbRows.length === 0) return null;
        const vb = vbRows[0];

        // Fetch related data in parallel
        const [keywords, dominantColors, otherColors] = await Promise.all([
            this.db
                .select({ keyword: vb_keyword.keyword })
                .from(vb_keyword)
                .where(eq(vb_keyword.vbId, visionBoardId)),
            this.db
                .select({ hexCode: vb_color.hexCode })
                .from(vb_color)
                .where(and(eq(vb_color.vbId, visionBoardId), eq(vb_color.dominant, true))),
            this.db
                .select({ hexCode: vb_color.hexCode })
                .from(vb_color)
                .where(and(eq(vb_color.vbId, visionBoardId), eq(vb_color.dominant, false))),
        ]);

        return {
            title: vb.title,
            description: vb.description,
            keywords: keywords.map((k) => k.keyword),
            dominantColorName: dominantColors[0] ? hexToColorName(dominantColors[0].hexCode) : null,
            colorNames: otherColors.map((c) => hexToColorName(c.hexCode)),
        };
    }
}
