import { useCallback, useEffect } from "react";
import { useFocusEffect } from "expo-router";
import NetInfo from "@react-native-community/netinfo";
import createClient from "../utils/honoClient";
import { useSceneStore, Scene } from "../store/sceneStore";
import { useAuthStore } from "../store/authStore";
import {
    getCachedThumbnail,
    downloadAndCacheThumbnail,
    invalidateCache,
} from "../utils/thumbnailCache";

interface ServerScene {
    id: string;
    userId: string | null;
    vbId: string | null;
    title: string;
    roomType: string | null;
    thumbnailPath: string | null;
    createdAt: string;
    updatedAt: string;
}

/**
 * Process a single scene and resolve its thumbnail.
 * Checks cache first, downloads if needed.
 */
const processSceneThumbnail = async (
    client: any,
    scene: ServerScene,
): Promise<Scene> => {
    let localThumbnailUri: string | undefined;
    let signedUrl: string | undefined;

    if (scene.thumbnailPath) {
        // Check if we have a valid cached version
        const cachedPath = await getCachedThumbnail(
            scene.id,
            scene.thumbnailPath,
        );

        if (cachedPath) {
            // Use cached local file
            localThumbnailUri = cachedPath;
        } else {
            // Need to fetch signed URL and download
            try {
                const thumbResponse = await client.api.ar.scene[
                    ":sceneId"
                ].thumbnail.$get({
                    param: { sceneId: scene.id },
                });

                if (thumbResponse.ok) {
                    const { url, path } = await thumbResponse.json();
                    signedUrl = url;

                    // Download and cache locally
                    const downloaded = await downloadAndCacheThumbnail(
                        scene.id,
                        path,
                        url,
                    );
                    if (downloaded) {
                        localThumbnailUri = downloaded;
                    }
                }
            } catch (error) {
                console.error(
                    `Failed to get thumbnail for scene ${scene.id}:`,
                    error,
                );
            }
        }
    }

    return {
        ...scene,
        thumbnailS3Path: scene.thumbnailPath || undefined,
        thumbnailUrl: localThumbnailUri || signedUrl, // Prefer local
    };
};

/**
 * Fetch scenes from server and resolve thumbnails.
 * This function checks the local cache first, and only downloads
 * from the server if the thumbnail is not cached or the S3 path has changed.
 */
const fetchScenesFromServer = async (token: string): Promise<Scene[]> => {
    const client = createClient(token);
    const response = await client.api.ar.scene.$get();

    if (!response.ok) {
        throw new Error("Failed to fetch scenes");
    }

    const serverScenes: ServerScene[] = await response.json();

    const scenesWithThumbnails: Scene[] = await Promise.all(
        serverScenes.map((scene) => processSceneThumbnail(client, scene)),
    );

    return scenesWithThumbnails;
};

export const useScenes = () => {
    const {
        scenes,
        isLoading,
        isSyncing,
        lastSyncedAt,
        isOffline,
        error,
        syncWithServer,
        setLoading,
        setSyncing,
        setLastSyncedAt,
        setOffline,
        setError,
        clearError,
    } = useSceneStore();

    const { token, isLoggedIn } = useAuthStore();

    const syncScenes = useCallback(async () => {
        if (!token || !isLoggedIn) {
            return;
        }

        const netInfo = await NetInfo.fetch();

        if (!netInfo.isConnected) {
            setOffline(true);
            return;
        }

        setOffline(false);
        setSyncing(true);
        clearError();

        try {
            const serverScenes = await fetchScenesFromServer(token);
            const deletedSceneIds = syncWithServer(serverScenes);

            for (const sceneId of deletedSceneIds) {
                await invalidateCache(sceneId);
            }

            setLastSyncedAt(new Date().toISOString());
        } catch (err) {
            const errorMessage =
                err instanceof Error ? err.message : "Failed to sync scenes";
            setError(errorMessage);
            console.error("Scene sync error:", err);
        } finally {
            setSyncing(false);
        }
    }, [
        token,
        isLoggedIn,
        syncWithServer,
        setLastSyncedAt,
        setSyncing,
        setOffline,
        setError,
        clearError,
    ]);

    useEffect(() => {
        setLoading(true);
        const timer = setTimeout(() => {
            setLoading(false);
        }, 100);

        return () => clearTimeout(timer);
    }, [setLoading]);

    useFocusEffect(
        useCallback(() => {
            syncScenes();
        }, [syncScenes]),
    );

    const refresh = useCallback(() => {
        return syncScenes();
    }, [syncScenes]);

    return {
        scenes,
        isLoading,
        isSyncing,
        isOffline,
        lastSyncedAt,
        error,
        refresh,
    };
};

export default useScenes;
