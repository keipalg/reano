import { useCallback, useEffect } from "react";
import { useFocusEffect } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { useRecolouredImageStore } from "@/store/recolouredImageStore";
import createClient from "@/utils/honoClient";
import {
    resolveThumbnailBatch,
    downloadAndCacheRecolouredImage,
    invalidateRecolouredImageCache,
} from "@/utils/recolouredImageCache";

export function useRecolouredImages() {
    const token = useAuthStore((state) => state.token);
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

    const {
        images,
        isLoading,
        isSyncing,
        error,
        syncWithServer,
        setLoading,
        setSyncing,
        setLastSyncedAt,
        setError,
        clearError,
    } = useRecolouredImageStore();

    const syncRecolouredImages = useCallback(async () => {
        if (!token || !isLoggedIn) return;

        setSyncing(true);
        clearError();

        try {
            const client = createClient(token);
            const res = await client.api["recoloured-images"].$get();
            if (!res.ok) throw new Error("Failed to fetch recoloured images");
            const { recolouredImages } = await res.json();

            // One AsyncStorage read for all images, parallel file checks.
            const cachedMap = await resolveThumbnailBatch(
                recolouredImages
                    .filter((item) => !!item.url && !!item.record.path)
                    .map((item) => ({
                        id: item.record.id,
                        path: item.record.path,
                    })),
            );

            const processed = recolouredImages.map((item) => {
                const cachedUri = cachedMap.get(item.record.id);

                // Cache miss: fire-and-forget download; thumbnailUrl starts as
                // the signed URL so the grid renders immediately.
                if (!cachedUri && item.url && item.record.path) {
                    downloadAndCacheRecolouredImage(
                        item.record.id,
                        item.record.path,
                        item.url,
                    ).catch(() => {});
                }

                return {
                    record: item.record,
                    url: item.url ?? undefined,
                    thumbnailUrl: cachedUri ?? item.url ?? undefined,
                };
            });

            const deletedIds = syncWithServer(processed);

            for (const id of deletedIds) {
                await invalidateRecolouredImageCache(id);
            }

            setLastSyncedAt(new Date().toISOString());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to sync recoloured images",
            );
        } finally {
            setSyncing(false);
        }
    }, [
        token,
        isLoggedIn,
        syncWithServer,
        setLastSyncedAt,
        setSyncing,
        setError,
        clearError,
    ]);

    // Show a brief loading flash on mount (same pattern as useScenes).
    useEffect(() => {
        setLoading(true);
        const timer = setTimeout(() => setLoading(false), 100);
        return () => clearTimeout(timer);
    }, [setLoading]);

    useFocusEffect(
        useCallback(() => {
            syncRecolouredImages();
        }, [syncRecolouredImages]),
    );

    return {
        recolouredImages: images,
        isLoading,
        isSyncing,
        error,
        refetch: syncRecolouredImages,
    };
}
