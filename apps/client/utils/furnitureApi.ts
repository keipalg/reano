import type { FilterParams } from "@/store/filterStore";
import type { FurnitureItem } from "@/components/furnitureList/types";
import createClient from "@/utils/honoClient";

export type FilterOptions = {
    categories: { id: string; name: string | null }[];
    brands: { id: string; name: string; websiteUrl: string | null }[];
    colors: string[];
};

export const fetchFilterOptions = async (
    token: string,
): Promise<FilterOptions> => {
    const client = createClient(token);
    const res = await client.api.furniture.filters.$get();
    if (!res.ok) throw new Error("Failed to fetch filter options");
    return (await res.json()) as FilterOptions;
};

export const fetchFurnitureList = async (
    token: string,
    filters?: Partial<FilterParams> & { roomTypeId?: string },
) => {
    const client = createClient(token);
    const query: Record<string, string> = {};
    if (filters?.categoryIds?.length) {
        query.categoryIds = filters.categoryIds.join(",");
    }
    if (filters?.brandIds?.length) {
        query.brandIds = filters.brandIds.join(",");
    }
    if (filters?.colors?.length) {
        query.colors = filters.colors.join(",");
    }
    if (filters?.minPrice !== null && filters?.minPrice !== undefined) {
        query.minPrice = String(filters.minPrice);
    }
    if (filters?.maxPrice !== null && filters?.maxPrice !== undefined) {
        query.maxPrice = String(filters.maxPrice);
    }
    if (filters?.roomTypeId) {
        query.roomTypeId = filters.roomTypeId;
    }
    const res = await client.api.furniture.$get({ query });
    if (!res.ok) throw new Error("Failed to fetch furniture list");
    return (await res.json()) as FurnitureItem[];
};

export type FurnitureCategoryItem = {
    id: string;
    name: string | null;
};

export type RoomTypeWithCategories = {
    id: string;
    name: string;
    roomFurniture: Array<{
        roomId: string | null;
        furnitureId: string | null;
        furnitureCategory: FurnitureCategoryItem | null;
    }>;
};

export const fetchRoomTypesWithCategories = async (
    token: string,
): Promise<RoomTypeWithCategories[]> => {
    const client = createClient(token);
    const res = await client.api.furniture.category.$get();
    if (!res.ok) throw new Error("Failed to fetch room types with categories");
    return (await res.json()) as RoomTypeWithCategories[];
};

export type VisionBoardRoomType = {
    id: string;
    name: string;
};

export type VisionBoardDetail = {
    id: string;
    title: string;
    description?: string;
    url?: string;
    roomTypes: VisionBoardRoomType[];
};

export const fetchVisionBoardDetail = async (
    token: string,
    vbId: string,
): Promise<VisionBoardDetail> => {
    const client = createClient(token);
    const res = await client.api.visionboard[":id"].$get({
        param: { id: vbId },
    });
    if (!res.ok) throw new Error("Failed to fetch vision board detail");
    const json = (await res.json()) as { visionBoard: VisionBoardDetail };
    return json.visionBoard;
};

export type RecommendationItem = {
    skuId: string;
    ranking: number;
};

export const fetchRecommendations = async (
    token: string,
    visionBoardId: string,
): Promise<RecommendationItem[]> => {
    const client = createClient(token);
    const res = await client.api.furniture.recommendations[
        ":visionBoardId"
    ].$get({
        param: { visionBoardId },
    });
    if (!res.ok) return [];
    return (await res.json()) as RecommendationItem[];
};
