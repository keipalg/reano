import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { useFavoriteStore } from "@/store/favoriteStore";
import createClient from "@/utils/honoClient";

export function useFavorites() {
    const token = useAuthStore((s) => s.token);
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const hydrate = useFavoriteStore((s) => s.hydrate);

    const syncFavorites = useCallback(async () => {
        if (!token || !isLoggedIn) return;
        try {
            const client = createClient(token);
            const res = await client.api.gallery.favorites.$get();
            if (!res.ok) return;
            const data = await res.json();
            hydrate(data);
        } catch {}
    }, [token, isLoggedIn, hydrate]);

    useFocusEffect(
        useCallback(() => {
            syncFavorites();
        }, [syncFavorites]),
    );

    return { refetch: syncFavorites };
}
