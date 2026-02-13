import { db } from "../../util/dbClient.js";
import { arSceneTable, screenshotTable } from "@reano/db";
import type { NewArScene } from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { SCREENSHOT_DIR, VIDEO_DIR } from "../../constants/fileConstants.js";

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
    ) {
        const path = `${SCREENSHOT_DIR}/${userId}/${Date.now()}.${fileExtension}`;
        await this.storage.upload(path, buffer, { contentType });
        const res = await db
            .insert(screenshotTable)
            .values({ sceneId: sceneId as any, type: "screenshot", path })
            .returning();
        const ss = res[0];
        const url = await this.storage.getSignedUrl?.(path);
        return { id: ss.id, url };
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
}
