import { useCallback, useEffect } from "react";
import { useFocusEffect } from "expo-router";
import NetInfo from "@react-native-community/netinfo";
import createClient from "../utils/honoClient";
import { useSceneStore, Scene } from "../store/sceneStore";
import { useAuthStore } from "../store/authStore";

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

const fetchScenesFromServer = async (token: string): Promise<Scene[]> => {
    const client = createClient(token);
    const response = await client.api.ar.scene.$get();

    if (!response.ok) {
        throw new Error("Failed to fetch scenes");
    }

    const serverScenes: ServerScene[] = await response.json();

    const scenesWithUrls: Scene[] = await Promise.all(
        serverScenes.map(async (scene) => {
            let thumbnailUrl: string | undefined;

            if (scene.thumbnailPath) {
                try {
                    const screenshotResponse = await client.api.ar.screenshot[
                        ":screenshotId"
                    ].$get({
                        param: { screenshotId: scene.thumbnailPath },
                    });

                    if (screenshotResponse.ok) {
                        const { url } = await screenshotResponse.json();
                        thumbnailUrl = url;
                    }
                } catch (error) {
                    console.error(
                        `Failed to get thumbnail URL for scene ${scene.id}:`,
                        error,
                    );
                }
            }

            return {
                ...scene,
                thumbnailUrl,
            };
        }),
    );

    return scenesWithUrls;
};

export const useScenes = () => {
    const {
        scenes,
        isLoading,
        isSyncing,
        lastSyncedAt,
        isOffline,
        error,
        mergeScenes,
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
            mergeScenes(serverScenes);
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
        mergeScenes,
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
