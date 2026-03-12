import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { useScreenshotStore } from "@/store/screenshotStore";
import createClient from "@/utils/honoClient";

export function useAllScreenshots() {
    const token = useAuthStore((s) => s.token);
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const setScreenshots = useScreenshotStore((s) => s.setScreenshots);

    const sync = useCallback(async () => {
        if (!token || !isLoggedIn) return;
        try {
            const client = createClient(token);
            const res = await client.api.ar.screenshot.$get();
            if (!res.ok) return;
            const data = await res.json();
            setScreenshots(
                data.screenshots.map((ss) => ({
                    id: ss.id,
                    sceneId: ss.sceneId ?? null,
                    url: ss.url ?? undefined,
                    sceneTitle: ss.sceneTitle ?? null,
                    createdAt: ss.createdAt,
                })),
            );
        } catch {}
    }, [token, isLoggedIn, setScreenshots]);

    useFocusEffect(
        useCallback(() => {
            sync();
        }, [sync]),
    );

    return { refetch: sync };
}
