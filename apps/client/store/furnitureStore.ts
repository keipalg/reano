import { create } from "zustand";

import type { FurnitureItem } from "@/components/furnitureList/types";

type FurnitureState = {
    selectedItem: FurnitureItem | null;
    setSelectedItem: (item: FurnitureItem | null) => void;
};

export const useFurnitureStore = create<FurnitureState>()((set) => ({
    selectedItem: null,
    setSelectedItem: (item) => set({ selectedItem: item }),
}));
