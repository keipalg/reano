import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";

const MODEL_CACHE_DIR = `${FileSystem.documentDirectory}models/`;
const MODEL_CACHE_METADATA_KEY = "model_cache_metadata";

export interface CachedModel {
    modelId: string;
    s3Path: string;
    localUri: string;
    cachedAt: string;
}

interface CacheMetadata {
    [modelId: string]: CachedModel;
}

/**
 * Ensure the model cache directory exists.
 */
const ensureCacheDir = async (): Promise<void> => {
    const dirInfo = await FileSystem.getInfoAsync(MODEL_CACHE_DIR);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(MODEL_CACHE_DIR, {
            intermediates: true,
        });
    }
};

/**
 * Get cache metadata from AsyncStorage.
 */
const getCacheMetadata = async (): Promise<CacheMetadata> => {
    try {
        const data = await AsyncStorage.getItem(MODEL_CACHE_METADATA_KEY);
        return data ? JSON.parse(data) : {};
    } catch (error) {
        console.error("Failed to get model cache metadata:", error);
        return {};
    }
};

/**
 * Save cache metadata to AsyncStorage.
 */
const saveCacheMetadata = async (metadata: CacheMetadata): Promise<void> => {
    try {
        await AsyncStorage.setItem(
            MODEL_CACHE_METADATA_KEY,
            JSON.stringify(metadata),
        );
    } catch (error) {
        console.error("Failed to save model cache metadata:", error);
    }
};

/**
 * Get the local URI for a cached model if it exists and is valid.
 * @param modelId - The model ID.
 * @param s3Path - The S3 path to check against (for cache invalidation).
 * @returns The local file URI or null if not cached or invalid.
 */
export const getCachedModel = async (
    modelId: string,
    s3Path: string,
): Promise<string | null> => {
    try {
        const metadata = await getCacheMetadata();
        const cached = metadata[modelId];

        if (!cached) {
            return null;
        }

        // Check if S3 path has changed (cache invalidation)
        if (cached.s3Path !== s3Path) {
            console.log(
                `S3 path changed for model ${modelId}, invalidating cache`,
            );
            await invalidateCache(modelId);
            return null;
        }

        // Verify the file still exists and path is valid
        try {
            const fileInfo = await FileSystem.getInfoAsync(cached.localUri);
            if (!fileInfo.exists) {
                console.log(
                    `Cached file missing for model ${modelId}, invalidating cache`,
                );
                await invalidateCache(modelId);
                return null;
            }
        } catch {
            console.log(
                `Cached file check failed for model ${modelId}, invalidating cache`,
            );
            await invalidateCache(modelId, false);
            return null;
        }

        return cached.localUri;
    } catch (error) {
        console.error("Failed to get cached model:", error);
        return null;
    }
};

/**
 * Download a model and cache it locally.
 * @param modelId - The model ID.
 * @param s3Path - The S3 path.
 * @param signedUrl - The signed URL to download from.
 * @returns The local file URI or null if download failed.
 */
export const downloadAndCacheModel = async (
    modelId: string,
    s3Path: string,
    signedUrl: string,
): Promise<string | null> => {
    try {
        await ensureCacheDir();

        const extension = s3Path.split(".").pop() || "glb";
        const localUri = `${MODEL_CACHE_DIR}${modelId}.${extension}`;

        // Download the file
        const downloadResult = await FileSystem.downloadAsync(
            signedUrl,
            localUri,
        );

        if (downloadResult.status !== 200) {
            console.error(
                `Failed to download model ${modelId}: HTTP ${downloadResult.status}`,
            );
            return null;
        }

        // Update cache metadata
        const metadata = await getCacheMetadata();
        metadata[modelId] = {
            modelId,
            s3Path,
            localUri,
            cachedAt: new Date().toISOString(),
        };
        await saveCacheMetadata(metadata);

        console.log(`Cached model ${modelId} at ${localUri}`);
        return localUri;
    } catch (error) {
        console.error("Failed to download and cache model:", error);
        return null;
    }
};

/**
 * Invalidate the cache for a specific model.
 * @param modelId - The model ID to invalidate.
 * @param deleteFile - Whether to delete the cached file (default: true)
 */
export const invalidateCache = async (
    modelId: string,
    deleteFile = true,
): Promise<void> => {
    try {
        const metadata = await getCacheMetadata();
        const cached = metadata[modelId];

        if (cached) {
            // Delete the file if requested and possible
            if (deleteFile) {
                try {
                    await FileSystem.deleteAsync(cached.localUri, {
                        idempotent: true,
                    });
                } catch {
                    console.log(
                        `Could not delete cached file for model ${modelId}, removing metadata anyway`,
                    );
                }
            }

            // Remove from metadata
            delete metadata[modelId];
            await saveCacheMetadata(metadata);
        }
    } catch (error) {
        console.error("Failed to invalidate model cache:", error);
    }
};

/**
 * Clear all cached models.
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
        for (const modelId of Object.keys(metadata)) {
            try {
                const cached = metadata[modelId];
                await FileSystem.deleteAsync(cached.localUri, {
                    idempotent: true,
                });
                deleted++;
            } catch (e: any) {
                errors.push(`Failed to delete ${modelId}: ${e.message}`);
            }
        }

        // Clear metadata
        await AsyncStorage.removeItem(MODEL_CACHE_METADATA_KEY);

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

        for (const modelId of Object.keys(metadata)) {
            try {
                const fileInfo = await FileSystem.getInfoAsync(
                    metadata[modelId].localUri,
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
        console.error("Failed to get model cache stats:", error);
        return { count: 0, totalSize: 0 };
    }
};
