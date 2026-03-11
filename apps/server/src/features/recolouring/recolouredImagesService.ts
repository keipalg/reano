import {
    recolouredImageTable,
    type NewRecolouredImage,
    type RecolouredImage,
} from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { and, eq } from "drizzle-orm";
import {
    RECOLOURED_IMAGES_DIR,
    SIGNED_URL_EXPIRY_SECONDS,
} from "../../constants/fileConstants.js";
import { db } from "../../util/dbClient.js";
import { RecolouredImageError } from "./recolouredImageError.js";
import { matchPaintColor } from "./paintColorService.js";

type SaveRecolouredImageInput = Omit<NewRecolouredImage, "path"> & {
    buffer: Buffer;
    contentType: string;
    fileExtension: string;
};

/**
 * Service for recoloured image record operations.
 */
export class RecolouredImagesService {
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
     * Upload a recoloured image to S3 and save the record to the database.
     * @param data - Image buffer, metadata, and user/scene context.
     * @returns The inserted record and a signed URL for the uploaded image.
     */
    async saveRecolouredImage(
        data: SaveRecolouredImageInput,
    ): Promise<{ record: RecolouredImage; url: string | undefined }> {
        const { buffer, contentType, fileExtension, ...metadata } = data;

        const path = `${RECOLOURED_IMAGES_DIR}/${metadata.userId}/${Date.now()}.${fileExtension}`;
        await this.storage.upload(path, buffer, { contentType });

        // Resolve SW paint color for the chosen hex — non-fatal if it fails.
        let paintData: {
            pantoneCode?: string | null;
            pantoneName?: string | null;
        } = {};
        if (metadata.hexCode && metadata.area === "wall") {
            try {
                const match = await matchPaintColor(metadata.hexCode);
                paintData = {
                    pantoneCode: match.code,    // repurposed: SW code e.g. "SW 6255"
                    pantoneName: match.name,    // repurposed: SW name e.g. "Antique White"
                };
                console.log(
                    `[RecolouredImagesService] Paint match for ${metadata.hexCode}:`,
                    match.name,
                    match.code ?? "(no code)",
                    match.aiGenerated ? "(AI)" : "(DB)",
                );
            } catch (e) {
                console.warn("[RecolouredImagesService] Paint color match failed (non-fatal):", e);
            }
        }

        const res = await db
            .insert(recolouredImageTable)
            .values({ ...metadata, path, ...paintData })
            .returning();
        const record = res[0];

        const url = await this.storage.getSignedUrl?.(path, {
            expiresIn: SIGNED_URL_EXPIRY_SECONDS,
        });
        console.log(
            "[RecolouredImagesService] Saved recoloured image:",
            record.id,
        );
        return { record, url };
    }

    /**
     * Read a file from storage into a Buffer.
     * Used to promote a temp-path enhanced image to permanent storage without
     * requiring the client to re-upload the bytes.
     * @param path - The S3 key to read.
     * @returns The file contents as a Buffer.
     */
    async readBuffer(path: string): Promise<Buffer> {
        const stream = await this.storage.get(path);
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        return Buffer.concat(chunks);
    }

    /**
     * Get all recoloured images for a user.
     * @param userId - The ID of the user.
     * @returns Array of recoloured image records with signed URLs.
     */
    async getRecolouredImages(
        userId: string,
    ): Promise<Array<{ record: RecolouredImage; url: string | undefined }>> {
        const images = await db
            .select()
            .from(recolouredImageTable)
            .where(eq(recolouredImageTable.userId, userId));
        console.log(
            "[RecolouredImagesService] Retrieved recoloured images:",
            images.length,
            "items",
        );
        // TODO: join with arSceneTable to include the scene title alongside each
        // record so the gallery can display it as a label when sceneId is set.
        return Promise.all(
            images.map(async (record) => ({
                record,
                url: await this.storage.getSignedUrl?.(record.path, {
                    expiresIn: SIGNED_URL_EXPIRY_SECONDS,
                }),
            })),
        );
    }

    /**
     * Get a single recoloured image record with a signed URL.
     * @param userId - The ID of the user.
     * @param id - The ID of the recoloured image record.
     * @returns The record and a signed URL for viewing the image.
     * @throws {RecolouredImageError} If the record is not found.
     */
    async getRecolouredImageById(
        userId: string,
        id: string,
    ): Promise<{ record: RecolouredImage; url: string | undefined }> {
        const record = await db.query.recolouredImageTable.findFirst({
            where: and(
                eq(recolouredImageTable.id, id),
                eq(recolouredImageTable.userId, userId),
            ),
        });
        if (!record)
            throw new RecolouredImageError("Recoloured image not found");

        const url = await this.storage.getSignedUrl?.(record.path, {
            expiresIn: SIGNED_URL_EXPIRY_SECONDS,
        });
        console.log(
            "[RecolouredImagesService] Retrieved recoloured image:",
            record.id,
        );
        return { record, url };
    }

    /**
     * Delete a recoloured image record by ID for a user.
     * @param userId - The ID of the user.
     * @param id - The ID of the recoloured image record.
     * @throws {RecolouredImageError} If the record is not found.
     */
    async deleteRecolouredImage(userId: string, id: string): Promise<void> {
        const res = await db
            .delete(recolouredImageTable)
            .where(
                and(
                    eq(recolouredImageTable.id, id),
                    eq(recolouredImageTable.userId, userId),
                ),
            )
            .returning({
                id: recolouredImageTable.id,
                path: recolouredImageTable.path,
            });
        if (res.length === 0) {
            throw new RecolouredImageError("Recoloured image not found");
        }
        await this.storage.delete(res[0].path);
        console.log("[RecolouredImagesService] Deleted recoloured image:", id);
    }
}
