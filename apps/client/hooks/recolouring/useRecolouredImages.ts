import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";

export function useRecolouredImages() {
    const token = useAuthStore((state) => state.token);

    const { data, isLoading, isRefetching, error, refetch } = useQuery({
        queryKey: ["recoloured-images"],
        queryFn: async () => {
            const client = createClient(token ?? "");
            const res = await client.api["recoloured-images"].$get();
            if (!res.ok) throw new Error("Failed to fetch recoloured images");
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
        recolouredImages: data?.recolouredImages ?? [],
        isLoading,
        isRefetching,
        error: error?.message ?? null,
        refetch,
    };
}