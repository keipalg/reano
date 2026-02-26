import { eq, recolouredImageTable } from "@reano/db";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { db } from "../../util/dbClient.js";
import { SIGNED_URL_EXPIRY_SECONDS } from "../../constants/fileConstants.js";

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
