import { FurnitureModel } from "@/components/ar/atTypes";
import { create } from "zustand";

type ARFurnitureState = {
    placedItems: FurnitureModel[];
    selectedPlane: { position: [number, number, number] } | null;
    addFurniture: (item: FurnitureModel) => void;
    removeFurniture: (skuId: string) => void;
    clearAll: () => void;
    setSelectedPlane: (plane: { position: [number, number, number] } | null) => void;
};

export const useARFurnitureStore = create<ARFurnitureState>()((set) => ({
    placedItems: [],
    selectedPlane: null,
    addFurniture: (item) =>
        set((state) => ({
            placedItems: [
                ...state.placedItems,
                {
                    ...item,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0],
                },
            ],
        })),
    removeFurniture: (skuId) =>
        set((state) => ({
            placedItems: state.placedItems.filter(
                (furniture) => furniture.skuId !== skuId,
            ),
        })),
    clearAll: () => set({ placedItems: [], selectedPlane: null }),
    setSelectedPlane: (plane) => set({ selectedPlane: plane }),
}));
