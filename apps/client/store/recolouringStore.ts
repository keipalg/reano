import { create } from "zustand";

type Masks = {
    wall: string | null;
    floor: string | null;
};

export type Surface = "wall" | "floor";

export const DEFAULT_RECENT_COLORS = [
    "#E8D5B7",
    "#A8C5A0",
    "#B8C5D6",
    "#D4A5A5",
    "#C5B8D4",
];

type RecolouringState = {
    imageUri: string | null;
    masks: Masks | null;
    isMaskPending: boolean;
    selectedSurface: Surface | null;
    selectedColor: string;
    recentColors: string[];
    setImageUri: (uri: string) => void;
    setMasks: (masks: Masks) => void;
    setIsMasksPending: (pending: boolean) => void;
    setSelectedSurface: (surface: Surface) => void;
    setSelectedColor: (color: string) => void;
    setRecentColors: (colors: string[]) => void;
    reset: () => void;
};

export const useRecolouringStore = create<RecolouringState>()((set) => ({
    imageUri: null,
    masks: null,
    isMaskPending: false,
    selectedSurface: null,
    selectedColor: "#4482F5",
    recentColors: DEFAULT_RECENT_COLORS,
    setIsMasksPending: (pending) => set({ isMaskPending: pending }),
    setImageUri: (uri) => set({ imageUri: uri }),
    setMasks: (masks) => set({ masks }),
    setSelectedSurface: (surface) => set({ selectedSurface: surface }),
    setSelectedColor: (color) => set({ selectedColor: color }),
    setRecentColors: (colors) => set({ recentColors: colors }),
    reset: () =>
        set({
            imageUri: null,
            masks: null,
            isMaskPending: false,
            selectedSurface: null,
            selectedColor: "#4482F5",
            recentColors: DEFAULT_RECENT_COLORS,
        }),
}));
