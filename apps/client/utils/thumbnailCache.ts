import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";

const THUMBNAIL_CACHE_DIR = `${FileSystem.documentDirectory}thumbnails/`;
const CACHE_METADATA_KEY = "thumbnail_cache_metadata";

export interface CachedThumbnail {
    sceneId: string;
    s3Path: string;
    localUri: string;
    cachedAt: string;
}

interface CacheMetadata {
    [sceneId: string]: CachedThumbnail;
}

/**
 * Ensure the thumbnail cache directory exists.
 */
const ensureCacheDir = async (): Promise<void> => {
    const dirInfo = await FileSystem.getInfoAsync(THUMBNAIL_CACHE_DIR);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(THUMBNAIL_CACHE_DIR, {
            intermediates: true,
        });
    }
};

/**
 * Get cache metadata from AsyncStorage.
 */
const getCacheMetadata = async (): Promise<CacheMetadata> => {
    try {
        const data = await AsyncStorage.getItem(CACHE_METADATA_KEY);
        return data ? JSON.parse(data) : {};
    } catch (error) {
        console.error("Failed to get cache metadata:", error);
        return {};
    }
};

/**
 * Save cache metadata to AsyncStorage.
 */
const saveCacheMetadata = async (metadata: CacheMetadata): Promise<void> => {
    try {
        await AsyncStorage.setItem(
            CACHE_METADATA_KEY,
            JSON.stringify(metadata),
        );
    } catch (error) {
        console.error("Failed to save cache metadata:", error);
    }
};

/**
 * Get the local URI for a cached thumbnail if it exists and is valid.
 * @param sceneId - The scene ID.
 * @param s3Path - The S3 path to check against (for cache invalidation).
 * @returns The local file URI or null if not cached or invalid.
 */
export const getCachedThumbnail = async (
    sceneId: string,
    s3Path: string,
): Promise<string | null> => {
    try {
        const metadata = await getCacheMetadata();
        const cached = metadata[sceneId];

        if (!cached) {
            return null;
        }

        // Check if S3 path has changed (cache invalidation)
        if (cached.s3Path !== s3Path) {
            console.log(
                `S3 path changed for scene ${sceneId}, invalidating cache`,
            );
            await invalidateCache(sceneId);
            return null;
        }

        // Verify the file still exists and path is valid
        try {
            const fileInfo = await FileSystem.getInfoAsync(cached.localUri);
            if (!fileInfo.exists) {
                console.log(
                    `Cached file missing for scene ${sceneId}, invalidating cache`,
                );
                await invalidateCache(sceneId);
                return null;
            }
        } catch {
            console.log(
                `Cached file check failed for scene ${sceneId}, invalidating cache`,
            );
            await invalidateCache(sceneId, false);
            return null;
        }

        return cached.localUri;
    } catch (error) {
        console.error("Failed to get cached thumbnail:", error);
        return null;
    }
};

/**
 * Download a thumbnail and cache it locally.
 * @param sceneId - The scene ID.
 * @param s3Path - The S3 path.
 * @param signedUrl - The signed URL to download from.
 * @returns The local file URI or null if download failed.
 */
export const downloadAndCacheThumbnail = async (
    sceneId: string,
    s3Path: string,
    signedUrl: string,
): Promise<string | null> => {
    try {
        await ensureCacheDir();

        const localUri = `${THUMBNAIL_CACHE_DIR}${sceneId}.jpg`;

        // Download the file
        const downloadResult = await FileSystem.downloadAsync(
            signedUrl,
            localUri,
        );

        if (downloadResult.status !== 200) {
            console.error(
                `Failed to download thumbnail for scene ${sceneId}: HTTP ${downloadResult.status}`,
            );
            return null;
        }

        // Update cache metadata
        const metadata = await getCacheMetadata();
        metadata[sceneId] = {
            sceneId,
            s3Path,
            localUri,
            cachedAt: new Date().toISOString(),
        };
        await saveCacheMetadata(metadata);

        console.log(`Cached thumbnail for scene ${sceneId} at ${localUri}`);
        return localUri;
    } catch (error) {
        console.error("Failed to download and cache thumbnail:", error);
        return null;
    }
};

/**
 * Invalidate the cache for a specific scene.
 * @param sceneId - The scene ID to invalidate.
 * @param deleteFile - Whether to delete the cached file (default: true)
 */
export const invalidateCache = async (
    sceneId: string,
    deleteFile = true,
): Promise<void> => {
    try {
        const metadata = await getCacheMetadata();
        const cached = metadata[sceneId];

        if (cached) {
            // Delete the file if requested and possible
            if (deleteFile) {
                try {
                    await FileSystem.deleteAsync(cached.localUri, {
                        idempotent: true,
                    });
                } catch {
                    console.log(
                        `Could not delete cached file for scene ${sceneId}, removing metadata anyway`,
                    );
                }
            }

            // Remove from metadata
            delete metadata[sceneId];
            await saveCacheMetadata(metadata);
        }
    } catch (error) {
        console.error("Failed to invalidate cache:", error);
    }
};

/**
 * Clear all cached thumbnails.
 * @returns Statistics about the cleanup operation.
 */
export const clearAllCache = async (): Promise<{
    deleted: number;
    errors: string[];
}> => {
    const errors: string[] = [];
    let deleted = 0;

    try {
        const metadata = await getCacheMetadata();

        // Delete all cached files
        for (const sceneId of Object.keys(metadata)) {
            try {
                const cached = metadata[sceneId];
                await FileSystem.deleteAsync(cached.localUri, {
                    idempotent: true,
                });
                deleted++;
            } catch (e: any) {
                errors.push(`Failed to delete ${sceneId}: ${e.message}`);
            }
        }

        // Clear metadata
        await AsyncStorage.removeItem(CACHE_METADATA_KEY);

        // Recreate directory
        await ensureCacheDir();
    } catch (error: any) {
        errors.push(`General error: ${error.message}`);
    }

    return { deleted, errors };
};

/**
 * Get cache statistics.
 * @returns Information about the cache.
 */
export const getCacheStats = async (): Promise<{
    count: number;
    totalSize: number;
}> => {
    try {
        const metadata = await getCacheMetadata();
        const count = Object.keys(metadata).length;
        let totalSize = 0;

        for (const sceneId of Object.keys(metadata)) {
            try {
                const fileInfo = await FileSystem.getInfoAsync(
                    metadata[sceneId].localUri,
                );
                if (fileInfo.exists && fileInfo.size) {
                    totalSize += fileInfo.size;
                }
            } catch {
                // Ignore errors for individual files
            }
        }

        return { count, totalSize };
    } catch (error) {
        console.error("Failed to get cache stats:", error);
        return { count: 0, totalSize: 0 };
    }
};
