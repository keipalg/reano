import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { useFilterStore } from "@/store/filterStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import { fetchFurnitureList, fetchRecommendations } from "@/utils/furnitureApi";
import type { FurnitureItem } from "@/components/furnitureList/types";

export function useFurnitureList() {
    const token = useAuthStore((state) => state.token);
    const filters = useFilterStore();
    const selectedVisionBoardId = useVisionBoardStore(
        (state) => state.selectedVisionBoardId,
    );

    const activeFilters = {
        categoryIds: filters.categoryIds,
        brandIds: filters.brandIds,
        colors: filters.colors,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
    };

    const { data: furnitureData, isLoading: isFurnitureLoading } = useQuery({
        queryKey: ["furniture", activeFilters],
        queryFn: () => fetchFurnitureList(token!, activeFilters),
        enabled: !!token,
    });

    const { data: recommendations, isLoading: isRecommendationsLoading } =
        useQuery({
            queryKey: ["recommendations", selectedVisionBoardId],
            queryFn: async () => {
                const result = await fetchRecommendations(token!, selectedVisionBoardId!);
                console.log("[AR] Recommendations fetched for visionBoardId:", selectedVisionBoardId, "— count:", result.length, "items:", result.map((r) => ({ skuId: r.skuId, ranking: r.ranking })));
                return result;
            },
            enabled: !!token && !!selectedVisionBoardId,
            // Poll every 4s while recommendations are empty (background generation in progress)
            refetchInterval: (query) => {
                const data = query.state.data;
                if (!data || data.length === 0) return 4000;
                return false;
            },
            refetchIntervalInBackground: false,
        });

    const uniqueItems = useMemo(() => {
        if (!furnitureData) return [];
        return furnitureData.filter(
            (item: FurnitureItem, index, self) =>
                index === self.findIndex((t) => t.sku.id === item.sku.id),
        );
    }, [furnitureData]);

    const sortedItems = useMemo(() => {
        if (!recommendations?.length) return uniqueItems;
        const rankMap = new Map(
            recommendations.map((r) => [r.skuId, r.ranking]),
        );
        return [...uniqueItems].sort(
            (a, b) =>
                (rankMap.get(b.sku.id) ?? -Infinity) -
                (rankMap.get(a.sku.id) ?? -Infinity),
        );
    }, [uniqueItems, recommendations]);

    // When a vision board is selected, wait for recommendations before
    // exposing items so the list never re-orders after initial render.
    const isWaitingForRecommendations =
        !!selectedVisionBoardId && isRecommendationsLoading;

    return {
        items: isWaitingForRecommendations ? [] : sortedItems,
        isLoading: isFurnitureLoading || isWaitingForRecommendations,
        isRecommending: !!selectedVisionBoardId,
    };
}
