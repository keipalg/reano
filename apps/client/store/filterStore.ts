import { create } from "zustand";

export type FilterParams = {
    categoryIds: string[];
    brandIds: string[];
    colors: string[];
    minPrice: number | null;
    maxPrice: number | null;
};

type FilterState = FilterParams & {
    setFilters: (params: Partial<FilterParams>) => void;
    resetFilters: () => void;
    activeCount: number;
};

const defaultFilters: FilterParams = {
    categoryIds: [],
    brandIds: [],
    colors: [],
    minPrice: null,
    maxPrice: null,
};

function computeActiveCount(params: FilterParams): number {
    let count = 0;
    if (params.categoryIds.length > 0) count++;
    if (params.brandIds.length > 0) count++;
    if (params.colors.length > 0) count++;
    if (params.minPrice !== null || params.maxPrice !== null) count++;
    return count;
}

export const useFilterStore = create<FilterState>((set) => ({
    ...defaultFilters,
    activeCount: 0,

    setFilters: (params) =>
        set(() => {
            const next: FilterParams = {
                categoryIds: params.categoryIds ?? [],
                brandIds: params.brandIds ?? [],
                colors: params.colors ?? [],
                minPrice:
                    params.minPrice !== undefined ? params.minPrice : null,
                maxPrice:
                    params.maxPrice !== undefined ? params.maxPrice : null,
            };
            return { ...next, activeCount: computeActiveCount(next) };
        }),

    resetFilters: () => set({ ...defaultFilters, activeCount: 0 }),
}));
