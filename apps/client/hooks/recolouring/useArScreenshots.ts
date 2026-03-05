import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";

export function useArScreenshots() {
    const token = useAuthStore((state) => state.token);

    const { data, isLoading, isRefetching, error, refetch } = useQuery({
        queryKey: ["ar-screenshots"],
        queryFn: async () => {
            const client = createClient(token ?? "");
            const res = await client.api.ar.screenshot.$get();
            if (!res.ok) throw new Error("Failed to fetch AR screenshots");
            return res.json();
        },
        enabled: !!token,
    });

    useFocusEffect(
        useCallback(() => {
            refetch();
        }, [refetch]),
    );

    return {
        screenshots: data?.screenshots ?? [],
        isLoading,
        isRefetching,
        error: error?.message ?? null,
        refetch,
    };
}
