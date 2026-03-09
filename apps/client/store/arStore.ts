import { FurnitureModel } from "@/components/ar/atTypes";
import { create } from "zustand";

type ARFurnitureState = {
    placedItems: FurnitureModel[];
    selectedPlane: { position: [number, number, number] } | null;
    isFurnitureSheetOpen: boolean;
    addFurniture: (item: FurnitureModel) => void;
    replaceFurniture: (oldSkuId: string, newItem: FurnitureModel) => void;
    removeFurniture: (skuId: string) => void;
    clearAll: () => void;
    setSelectedPlane: (plane: { position: [number, number, number] } | null) => void;
    setFurnitureSheetOpen: (open: boolean) => void;
};

export const useARFurnitureStore = create<ARFurnitureState>()((set) => ({
    placedItems: [],
    selectedPlane: null,
    isFurnitureSheetOpen: false,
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
    replaceFurniture: (oldSkuId, newItem) =>
        set((state) => ({
            placedItems: state.placedItems.map((furniture) =>
                furniture.skuId === oldSkuId
                    ? { ...newItem, position: furniture.position, rotation: furniture.rotation }
                    : furniture,
            ),
        })),
    removeFurniture: (skuId) =>
        set((state) => ({
            placedItems: state.placedItems.filter(
                (furniture) => furniture.skuId !== skuId,
            ),
        })),
    clearAll: () => set({ placedItems: [], selectedPlane: null }),
    setSelectedPlane: (plane) => set({ selectedPlane: plane }),
    setFurnitureSheetOpen: (open) => set({ isFurnitureSheetOpen: open }),
}));
