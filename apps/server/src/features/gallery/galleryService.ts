import {
    and,
    eq,
    recolouredImageFavoriteTable,
    recolouredImageTable,
    screenshotFavoriteTable,
    screenshotTable,
} from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { db } from "../../util/dbClient.js";
import { SIGNED_URL_EXPIRY_SECONDS } from "../../constants/fileConstants.js";

export class GalleryError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "GalleryError";
    }
}

export class GalleryService {
    private storage: IStorageProvider;

    constructor() {
        const bucket = process.env.S3_BUCKET;
        const region = process.env.S3_REGION;
        if (!bucket || !region) {
            throw new Error("S3 bucket or region not set");
        }
        this.storage = createStorage(bucket, region);
    }

    /**
     * Get the IDs of all favorited screenshots and recoloured images for a user.
     * Lightweight — used to hydrate the client-side favorites store.
     * @param userId - The ID of the user.
     * @returns Sets of favorited IDs for each type.
     */
    async getFavorites(userId: string): Promise<{
        screenshotIds: string[];
        recolouredImageIds: string[];
    }> {
        console.log("[GalleryService] Fetching favorites for user:", userId);
        const [screenshotRows, recolouredImageRows] = await Promise.all([
            db
                .select({ id: screenshotFavoriteTable.screenshotId })
                .from(screenshotFavoriteTable)
                .where(eq(screenshotFavoriteTable.userId, userId)),
            db
                .select({ id: recolouredImageFavoriteTable.recolouredImageId })
                .from(recolouredImageFavoriteTable)
                .where(eq(recolouredImageFavoriteTable.userId, userId)),
        ]);

        const result = {
            screenshotIds: screenshotRows.map((r) => r.id),
            recolouredImageIds: recolouredImageRows.map((r) => r.id),
        };
        console.log(
            `[GalleryService] Fetched ${result.screenshotIds.length} screenshot and ${result.recolouredImageIds.length} recoloured image favorites for user:`,
            userId,
        );
        return result;
    }

    async addFavorite(userId: string, type: "screenshot" | "recoloured-image", id: string): Promise<void> {
        console.log(`[GalleryService] Adding ${type} to favorites:`, id, "for user:", userId);
        if (type === "screenshot") {
            const screenshot = await db.query.screenshotTable.findFirst({
                where: eq(screenshotTable.id, id),
            });
            if (!screenshot) throw new GalleryError("Screenshot not found");
            await db
                .insert(screenshotFavoriteTable)
                .values({ userId, screenshotId: id })
                .onConflictDoNothing();
        } else {
            const image = await db.query.recolouredImageTable.findFirst({
                where: and(
                    eq(recolouredImageTable.id, id),
                    eq(recolouredImageTable.userId, userId),
                ),
            });
            if (!image) throw new GalleryError("Recoloured image not found");
            await db
                .insert(recolouredImageFavoriteTable)
                .values({ userId, recolouredImageId: id })
                .onConflictDoNothing();
        }
        console.log(`[GalleryService] Added ${type} to favorites:`, id);
    }

    async removeFavorite(userId: string, type: "screenshot" | "recoloured-image", id: string): Promise<void> {
        console.log(`[GalleryService] Removing ${type} from favorites:`, id, "for user:", userId);
        if (type === "screenshot") {
            const res = await db
                .delete(screenshotFavoriteTable)
                .where(
                    and(
                        eq(screenshotFavoriteTable.userId, userId),
                        eq(screenshotFavoriteTable.screenshotId, id),
                    ),
                )
                .returning();
            if (res.length === 0) throw new GalleryError("Favorite not found");
        } else {
            const res = await db
                .delete(recolouredImageFavoriteTable)
                .where(
                    and(
                        eq(recolouredImageFavoriteTable.userId, userId),
                        eq(recolouredImageFavoriteTable.recolouredImageId, id),
                    ),
                )
                .returning();
            if (res.length === 0) throw new GalleryError("Favorite not found");
        }
        console.log(`[GalleryService] Removed ${type} from favorites:`, id);
    }

    /**
     * Get all recoloured images for a specific scene.
     * @param sceneId - The ID of the scene.
     * @returns Array of recoloured image records with signed URLs.
     */
    async getRecolouredImagesBySceneId(sceneId: string) {
        const images = await db.query.recolouredImageTable.findMany({
            where: eq(recolouredImageTable.sceneId, sceneId),
            orderBy: (table, { desc }) => desc(table.createdAt),
        });

        return Promise.all(
            images.map(async (record) => ({
                id: record.id,
                path: record.path,
                area: record.area,
                hexCode: record.hexCode,
                createdAt: record.createdAt,
                url: await this.storage.getSignedUrl?.(record.path, {
                    expiresIn: SIGNED_URL_EXPIRY_SECONDS,
                }),
            })),
        );
    }
}
