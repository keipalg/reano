import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const RECOLOURED_IMAGE_CACHE_DIR = `${FileSystem.documentDirectory}recoloured-images/`;
const CACHE_METADATA_KEY = "recoloured_image_cache_metadata";

/** Max width (px) for cached thumbnails — keeps file sizes small for grid display. */
const THUMBNAIL_MAX_WIDTH = 800;

interface CachedRecolouredImage {
    id: string;
    path: string;
    localUri: string;
    cachedAt: string;
}

interface CacheMetadata {
    [id: string]: CachedRecolouredImage;
}

const ensureCacheDir = async (): Promise<void> => {
    const dirInfo = await FileSystem.getInfoAsync(RECOLOURED_IMAGE_CACHE_DIR);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(RECOLOURED_IMAGE_CACHE_DIR, {
            intermediates: true,
        });
    }
};

const getCacheMetadata = async (): Promise<CacheMetadata> => {
    try {
        const data = await AsyncStorage.getItem(CACHE_METADATA_KEY);
        return data ? JSON.parse(data) : {};
    } catch {
        return {};
    }
};

const saveCacheMetadata = async (metadata: CacheMetadata): Promise<void> => {
    try {
        await AsyncStorage.setItem(CACHE_METADATA_KEY, JSON.stringify(metadata));
    } catch (error) {
        console.error("[RecolouredImageCache] Failed to save metadata:", error);
    }
};

/**
 * Resolves thumbnails for a batch of images in one AsyncStorage read.
 * Returns a map of id → local file URI for every cache hit.
 * Stale/missing entries are pruned from metadata automatically.
 */
export const resolveThumbnailBatch = async (
    items: Array<{ id: string; path: string }>,
): Promise<Map<string, string>> => {
    const result = new Map<string, string>();
    if (items.length === 0) return result;

    const metadata = await getCacheMetadata();
    const staleIds: string[] = [];

    await Promise.all(
        items.map(async ({ id, path }) => {
            const cached = metadata[id];
            if (!cached) return;

            if (cached.path !== path) {
                staleIds.push(id);
                return;
            }

            const fileInfo = await FileSystem.getInfoAsync(cached.localUri);
            if (!fileInfo.exists) {
                staleIds.push(id);
                return;
            }

            result.set(id, cached.localUri);
        }),
    );

    // Prune stale entries in one write (instead of one write per stale item).
    if (staleIds.length > 0) {
        for (const id of staleIds) delete metadata[id];
        await saveCacheMetadata(metadata);
    }

    return result;
};

/**
 * Downloads a recoloured image from the signed URL, resizes it to
 * THUMBNAIL_MAX_WIDTH, and caches the result locally.
 * Returns the local file URI, or null if the operation failed.
 */
export const downloadAndCacheRecolouredImage = async (
    id: string,
    path: string,
    signedUrl: string,
): Promise<string | null> => {
    const rawUri = `${RECOLOURED_IMAGE_CACHE_DIR}${id}_raw_${Date.now()}.jpg`;
    let manipulatedUri: string | null = null;

    try {
        await ensureCacheDir();

        // 1. Download full-res image to a temp file.
        const downloadResult = await FileSystem.downloadAsync(signedUrl, rawUri);
        if (downloadResult.status !== 200) {
            console.error(
                `[RecolouredImageCache] Download failed for ${id}: HTTP ${downloadResult.status}`,
            );
            return null;
        }

        // 2. Resize to thumbnail width.
        const imageRef = await ImageManipulator.manipulate(rawUri)
            .resize({ width: THUMBNAIL_MAX_WIDTH })
            .renderAsync();
        const manipulated = await imageRef.saveAsync({
            compress: 0.85,
            format: SaveFormat.JPEG,
        });
        manipulatedUri = manipulated.uri;

        // 3. Copy to a stable cache path (manipulator output goes to a temp dir).
        const localUri = `${RECOLOURED_IMAGE_CACHE_DIR}${id}.jpg`;
        await FileSystem.copyAsync({ from: manipulatedUri, to: localUri });

        // 4. Persist cache metadata.
        const metadata = await getCacheMetadata();
        metadata[id] = { id, path, localUri, cachedAt: new Date().toISOString() };
        await saveCacheMetadata(metadata);

        return localUri;
    } catch (error) {
        console.error("[RecolouredImageCache] Failed to download and cache:", error);
        return null;
    } finally {
        // Clean up temp files regardless of success or failure.
        await FileSystem.deleteAsync(rawUri, { idempotent: true });
        if (manipulatedUri) {
            await FileSystem.deleteAsync(manipulatedUri, { idempotent: true });
        }
    }
};

/**
 * Removes a single entry from the cache (and deletes the local file).
 */
export const invalidateRecolouredImageCache = async (
    id: string,
    deleteFile = true,
): Promise<void> => {
    try {
        const metadata = await getCacheMetadata();
        const cached = metadata[id];

        if (cached) {
            if (deleteFile) {
                try {
                    await FileSystem.deleteAsync(cached.localUri, { idempotent: true });
                } catch {
                    // Ignore file deletion errors
                }
            }
            delete metadata[id];
            await saveCacheMetadata(metadata);
        }
    } catch (error) {
        console.error("[RecolouredImageCache] Failed to invalidate cache:", error);
    }
};
