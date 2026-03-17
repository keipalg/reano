import { db } from "../../util/dbClient.js";
import { arSceneTable, screenshotTable, placedFurnitureTable } from "@reano/db";
import type { NewArScene, NewPlacedFurniture } from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import {
    SCREENSHOT_DIR,
    VIDEO_DIR,
    SCENE_THUMBNAILS_DIR,
} from "../../constants/fileConstants.js";
import { eq, inArray } from "drizzle-orm";

/**
 * Service for AR-related operations.
 */
export class ArService {
    private storage: IStorageProvider;

    /**
     * Initialize the storage provider using S3 environment variables.
     * @throws {Error} If S3_BUCKET or S3_REGION environment variables are not set.
     */
    constructor() {
        const bucket = process.env.S3_BUCKET;
        const region = process.env.S3_REGION;
        if (!bucket || !region) {
            throw new Error("S3 bucket or region not set");
        }
        this.storage = createStorage(bucket, region);
    }

    /**
     * Get a signed URL for a 3D model by its ID.
     * @param modelId - The ID of the 3D model to fetch.
     * @returns A signed URL string (or undefined if provider returns undefined).
     * @throws {Error} If the model is not found.
     */
    async getSignedModelUrl(modelId: string) {
        const obj = await db.query.object3DTable.findFirst({
            where: (table, { eq }) => eq(table.id, modelId),
        });
        if (!obj) throw new Error("model not found");
        const url = await this.storage.getSignedUrl?.(obj.path, {
            expiresIn: 60 * 60,
        });
        return url;
    }

    async getScenesForUser(userId: string) {
        const scenes = await db.query.arSceneTable.findMany({
            where: (table, { eq }) => eq(table.userId, userId),
            orderBy: (table, { desc }) => [desc(table.updatedAt)],
        });
        return scenes;
    }

    /**
     * Create a new AR scene record.
     * @param userId - The ID of the user creating the scene.
     * @param sceneJson - Partial scene data (title, roomType, thumbnailPath).
     * @returns The inserted scene record.
     */
    async createScene(userId: string, sceneJson: any) {
        const toInsert: NewArScene = {
            userId: userId as any,
            title: sceneJson.title || "Untitled",
            roomType: sceneJson.roomType || null,
            thumbnailPath: sceneJson.thumbnailPath || null,
            vbId: sceneJson.vbId || null,
        };
        const res = await db.insert(arSceneTable).values(toInsert).returning();
        return res[0];
    }

    /**
     * Get a signed URL for a screenshot by its ID.
     * @param screenshotId - The ID of the screenshot.
     * @returns A signed URL string (or undefined).
     * @throws {Error} If the screenshot is not found.
     */
    async getSignedScreenshotUrl(screenshotId: string) {
        const ss = await db.query.screenshotTable.findFirst({
            where: (table, { eq }) => eq(table.id, screenshotId),
        });
        if (!ss) throw new Error("screenshot not found");
        const url = await this.storage.getSignedUrl?.(ss.path, {
            expiresIn: 60 * 60,
        });
        return url;
    }

    /**
     * Get all screenshots across all scenes belonging to a user.
     * @param userId - The ID of the user.
     * @returns Array of screenshot records with signed URLs and sceneId.
     */
    async getAllScreenshotsForUser(userId: string) {
        const scenes = await db.query.arSceneTable.findMany({
            where: (table, { eq }) => eq(table.userId, userId),
            columns: { id: true, title: true },
        });

        if (scenes.length === 0) return [];

        const sceneIds = scenes.map((s) => s.id);
        const sceneTitleById = Object.fromEntries(scenes.map((s) => [s.id, s.title]));
        const screenshots = await db.query.screenshotTable.findMany({
            where: (table, { and, eq }) =>
                and(
                    inArray(table.sceneId, sceneIds),
                    eq(table.type, "screenshot"),
                ),
            orderBy: (table, { desc }) => desc(table.createdAt),
        });

        return Promise.all(
            screenshots.map(async (ss) => {
                const url = await this.storage.getSignedUrl?.(ss.path, {
                    expiresIn: 60 * 60,
                });
                return {
                    id: ss.id,
                    sceneId: ss.sceneId,
                    sceneTitle: ss.sceneId ? (sceneTitleById[ss.sceneId] ?? null) : null,
                    type: ss.type,
                    path: ss.path,
                    url,
                    createdAt: ss.createdAt,
                };
            }),
        );
    }

    /**
     * Get all screenshots for a scene.
     * @param sceneId - The ID of the scene.
     * @returns Array of screenshot records with signed URLs.
     */
    async getScreenshotsBySceneId(sceneId: string) {
        const screenshots = await db.query.screenshotTable.findMany({
            where: (table, { eq }) => eq(table.sceneId, sceneId),
            orderBy: (table, { desc }) => desc(table.createdAt),
        });

        const results = await Promise.all(
            screenshots.map(async (ss) => {
                const url = await this.storage.getSignedUrl?.(ss.path, {
                    expiresIn: 60 * 60,
                });
                return {
                    id: ss.id,
                    type: ss.type,
                    path: ss.path,
                    url,
                    createdAt: ss.createdAt,
                };
            }),
        );

        return results;
    }

    /**
     * Get all videos for a scene.
     * @param sceneId - The ID of the scene.
     * @returns Array of video records with signed URLs.
     */
    async getVideosBySceneId(sceneId: string) {
        const screenshots = await db.query.screenshotTable.findMany({
            where: (table, { and, eq, like }) =>
                and(eq(table.sceneId, sceneId), like(table.type, "video/%")),
            orderBy: (table, { desc }) => desc(table.createdAt),
        });

        const results = await Promise.all(
            screenshots.map(async (ss) => {
                const url = await this.storage.getSignedUrl?.(ss.path, {
                    expiresIn: 60 * 60,
                });
                return {
                    id: ss.id,
                    type: ss.type,
                    path: ss.path,
                    url,
                    createdAt: ss.createdAt,
                };
            }),
        );

        return results;
    }

    /**
     * Delete a screenshot/video record.
     * @param screenshotId - The ID of the screenshot to delete.
     * @param userId - The ID of the user (for authorization).
     */
    async deleteScreenshot(screenshotId: string, userId: string) {
        const ss = await db.query.screenshotTable.findFirst({
            where: (table, { eq }) => eq(table.id, screenshotId),
        });

        if (!ss) {
            throw new Error("Screenshot not found");
        }

        // Get the scene to verify ownership
        if (ss.sceneId) {
            const scene = await db.query.arSceneTable.findFirst({
                where: (table, { eq }) => eq(table.id, ss.sceneId!),
            });
            if (scene && scene.userId !== userId) {
                throw new Error("Not authorized to delete this screenshot");
            }
        }

        // Delete from S3
        await this.storage.delete?.(ss.path);

        // Delete from database
        await db
            .delete(screenshotTable)
            .where(eq(screenshotTable.id, screenshotId));

        return { success: true };
    }

    /**
     * Delete a scene and all its related screenshots/videos.
     * @param sceneId - The ID of the scene to delete.
     * @param userId - The ID of the user (for authorization).
     */
    async deleteScene(sceneId: string, userId: string) {
        // Get the scene to verify ownership
        return await db.transaction(async (tx) => {
            const scene = await tx.query.arSceneTable.findFirst({
                where: (table, { eq }) => eq(table.id, sceneId),
            });

            if (!scene) {
                throw new Error("Scene not found");
            }

            if (scene.userId !== userId) {
                throw new Error("Not authorized to delete this scene");
            }

            // Get all screenshots/videos for this scene
            const screenshots = await tx.query.screenshotTable.findMany({
                where: (table, { eq }) => eq(table.sceneId, sceneId),
            });

            // Delete each screenshot/video from S3
            for (const ss of screenshots) {
                try {
                    await this.storage.delete?.(ss.path);
                } catch (e) {
                    console.error(`Failed to delete file ${ss.path}:`, e);
                }
            }

            // Delete all screenshot records from database
            await tx
                .delete(screenshotTable)
                .where(eq(screenshotTable.sceneId, sceneId));

            // Delete the scene record
            await tx.delete(arSceneTable).where(eq(arSceneTable.id, sceneId));

            return { success: true, deletedCount: screenshots.length };
        });
    }

    /**
     * Save a screenshot buffer to storage and record it in the database.
     * @param userId - The ID of the user uploading.
     * @param sceneId - Optional scene ID to associate the screenshot with.
     * @param buffer - The image buffer to upload.
     * @param filename - Original filename.
     * @param contentType - MIME type of the file (e.g., "image/png").
     * @returns An object with the new record id and a signed url.
     */
    async saveScreenshot(
        userId: string,
        sceneId: string | null,
        buffer: Buffer,
        contentType: string,
        fileExtension: string,
        customPath?: string,
    ) {
        const path =
            customPath ||
            `${SCREENSHOT_DIR}/${userId}/${Date.now()}.${fileExtension}`;
        await this.storage.upload(path, buffer, { contentType });
        const res = await db
            .insert(screenshotTable)
            .values({ sceneId: sceneId as any, type: "screenshot", path })
            .returning();
        const ss = res[0];
        const url = await this.storage.getSignedUrl?.(path);
        return { id: ss.id, url, path };
    }

    /**
     * Get a signed URL for a video by its ID.
     * @param videoId - The ID of the video record.
     * @returns A signed URL string (or undefined).
     * @throws {Error} If the video is not found.
     */
    async getSignedVideoUrl(videoId: string) {
        const v = await db.query.screenshotTable.findFirst({
            where: (table, { eq }) => eq(table.id, videoId),
        });
        if (!v) throw new Error("video not found");
        const url = await this.storage.getSignedUrl?.(v.path, {
            expiresIn: 60 * 60,
        });
        return url;
    }

    /**
     * Save a video buffer to storage and record it in the database.
     * @param sceneId - Optional scene ID to associate the video with.
     * @param buffer - The video buffer to upload.
     * @param filename - Original filename.
     * @param contentType - MIME type of the file (e.g., "video/mp4").
     * @returns An object with the new record id and a signed url.
     */
    async saveVideo(
        userId: string,
        sceneId: string | null,
        buffer: Buffer,
        contentType: string,
        fileExtension: string,
    ) {
        const path = `${VIDEO_DIR}/${userId}/${Date.now()}.${fileExtension}`;
        await this.storage.upload(path, buffer, { contentType });
        const res = await db
            .insert(screenshotTable)
            .values({ sceneId: sceneId as any, type: contentType, path })
            .returning();
        const v = res[0];
        const url = await this.storage.getSignedUrl?.(v.path, {
            expiresIn: 60 * 60,
        });
        return { id: v.id, url };
    }

    /**
     * Get a scene by ID and verify it belongs to the user.
     * @param sceneId - The ID of the scene.
     * @param userId - The ID of the user.
     * @returns The scene record or null if not found.
     */
    async getScene(sceneId: string, userId: string) {
        const scene = await db.query.arSceneTable.findFirst({
            where: (table, { eq }) => eq(table.id, sceneId),
        });
        if (!scene || scene.userId !== userId) {
            return null;
        }
        return scene;
    }

    /**
     * Get a signed URL for a scene thumbnail.
     * @param sceneId - The ID of the scene.
     * @returns An object with the signed URL and S3 path, or null if no thumbnail.
     */
    async getSceneThumbnailSignedUrl(sceneId: string) {
        const scene = await db.query.arSceneTable.findFirst({
            where: (table, { eq }) => eq(table.id, sceneId),
        });
        if (!scene?.thumbnailPath) return null;

        const url = await this.storage.getSignedUrl?.(scene.thumbnailPath, {
            expiresIn: 60 * 60,
        });
        return { url, path: scene.thumbnailPath };
    }

    /**
     * Upload a thumbnail for a scene and update the scene record.
     * @param userId - The ID of the user uploading.
     * @param sceneId - The ID of the scene.
     * @param buffer - The image buffer to upload.
     * @param contentType - MIME type of the file.
     * @param fileExtension - File extension (e.g., "png", "jpg").
     * @returns An object with the S3 path and signed URL.
     */
    async uploadSceneThumbnail(
        userId: string,
        sceneId: string,
        buffer: Buffer,
        contentType: string,
        fileExtension: string,
    ) {
        const path = `${SCENE_THUMBNAILS_DIR}/${userId}/${sceneId}_${Date.now()}.${fileExtension}`;
        await this.storage.upload(path, buffer, { contentType });

        // Update the scene record with the new thumbnail path
        await db
            .update(arSceneTable)
            .set({ thumbnailPath: path })
            .where(eq(arSceneTable.id, sceneId));

        const url = await this.storage.getSignedUrl?.(path, {
            expiresIn: 60 * 60,
        });
        return { path, url };
    }

    /**
     * Upload a scene thumbnail before the scene is created.
     * @param userId - The ID of the user uploading.
     * @param buffer - The image buffer to upload.
     * @param contentType - MIME type of the file.
     * @param fileExtension - File extension (e.g., "png", "jpg").
     * @returns An object with the S3 path and signed URL.
     */
    async uploadSceneThumbnailPreCreate(
        userId: string,
        buffer: Buffer,
        contentType: string,
        fileExtension: string,
    ) {
        const path = `${SCENE_THUMBNAILS_DIR}/${userId}/${Date.now()}.${fileExtension}`;
        await this.storage.upload(path, buffer, { contentType });

        const url = await this.storage.getSignedUrl?.(path, {
            expiresIn: 60 * 60,
        });
        return { path, url };
    }

    /**
     * Get all placed furniture for a scene.
     * @param sceneId - The ID of the scene.
     * @returns Array of placed furniture records.
     */
    async getPlacedFurnitureBySceneId(sceneId: string) {
        const furniture = await db.query.placedFurnitureTable.findMany({
            where: (table, { eq }) => eq(table.sceneId, sceneId),
        });
        return furniture;
    }

    /**
     * Save placed furniture for a scene. Replaces all existing furniture for the scene.
     * @param sceneId - The ID of the scene.
     * @param items - Array of furniture items to save.
     * @returns The saved furniture records.
     */
    async savePlacedFurniture(
        sceneId: string,
        items: Array<{
            skuId: string;
            positionX: number;
            positionY: number;
            positionZ: number;
            rotationX: number;
            rotationY: number;
            rotationZ: number;
            scale: number;
        }>,
    ) {
        return await db.transaction(async (tx) => {
            // Delete existing furniture for this scene
            await tx
                .delete(placedFurnitureTable)
                .where(eq(placedFurnitureTable.sceneId, sceneId));

            // Insert new furniture
            if (items.length > 0) {
                const toInsert: NewPlacedFurniture[] = items.map((item) => ({
                    sceneId: sceneId as any,
                    skuId: item.skuId as any,
                    positionX: item.positionX,
                    positionY: item.positionY,
                    positionZ: item.positionZ,
                    rotationX: item.rotationX,
                    rotationY: item.rotationY,
                    rotationZ: item.rotationZ,
                    scale: item.scale,
                }));

                await tx.insert(placedFurnitureTable).values(toInsert);
            }

            return { success: true, count: items.length };
        });
    }
}
