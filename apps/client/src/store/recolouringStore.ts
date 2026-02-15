import { create } from "zustand";
import { MaskArea } from "../api/recolouringApi";

type RecolouringState = {
    imageUri: string | null;
    activeArea: MaskArea;
    selectedColor: string;
    setImageUri: (uri: string) => void;
    setActiveArea: (area: MaskArea) => void;
    setSelectedColor: (color: string) => void;
    reset: () => void;
};

export const useRecolouringStore = create<RecolouringState>((set) => ({
    imageUri: null,
    activeArea: "wall",
    selectedColor: "#FFFFFF",
    setImageUri: (uri) => set({ imageUri: uri }),
    setActiveArea: (area) => set({ activeArea: area }),
    setSelectedColor: (color) => set({ selectedColor: color }),
    reset: () =>
        set({
            imageUri: null,
            activeArea: "wall",
            selectedColor: "#FFFFFF",
        }),
}));
