import { create } from "zustand";

type Masks = {
    wall: string | null;
    floor: string | null;
};

export type Surface = "wall" | "floor";

type RecolouringState = {
    imageUri: string | null;
    imageMimeType: string | null;
    masks: Masks | null;
    isMaskPending: boolean;
    suggestedColors: string[] | null;
    isSuggestColorsPending: boolean;
    selectedSurface: Surface | null;
    selectedColor: string;
    recentColors: string[];
    // Keyed by `${colorHex}_${surface}` so polished results persist when the
    // user switches colors and comes back.
    enhancedImages: Record<string, string>;
    setImageUri: (uri: string) => void;
    setImageMimeType: (mimeType: string) => void;
    setMasks: (masks: Masks) => void;
    setIsMasksPending: (pending: boolean) => void;
    setIsSuggestColorsPending: (pending: boolean) => void;
    applyColorSuggestions: (colors: string[]) => void;
    setSelectedSurface: (surface: Surface) => void;
    setSelectedColor: (color: string) => void;
    setRecentColors: (colors: string[]) => void;
    setEnhancedImage: (colorHex: string, surface: Surface, uri: string) => void;
    reset: () => void;
};

export const useRecolouringStore = create<RecolouringState>()((set) => ({
    imageUri: null,
    imageMimeType: null,
    masks: null,
    isMaskPending: false,
    suggestedColors: null,
    isSuggestColorsPending: false,
    selectedSurface: null,
    selectedColor: "#FFC1C1",
    recentColors: [],
    enhancedImages: {},
    setIsMasksPending: (pending) => set({ isMaskPending: pending }),
    setImageUri: (uri) => set({ imageUri: uri }),
    setImageMimeType: (mimeType) => set({ imageMimeType: mimeType }),
    setMasks: (masks) => set({ masks }),
    setIsSuggestColorsPending: (pending) =>
        set({ isSuggestColorsPending: pending }),
    applyColorSuggestions: (colors) =>
        set({
            suggestedColors: colors,
            recentColors: colors.slice(0, 5),
            isSuggestColorsPending: false,
        }),
    setSelectedSurface: (surface) => set({ selectedSurface: surface }),
    setSelectedColor: (color) => set({ selectedColor: color }),
    setRecentColors: (colors) => set({ recentColors: colors }),
    setEnhancedImage: (colorHex, surface, uri) =>
        set((state) => ({
            enhancedImages: {
                ...state.enhancedImages,
                [`${colorHex}_${surface}`]: uri,
            },
        })),
    reset: () =>
        set({
            imageUri: null,
            imageMimeType: null,
            masks: null,
            isMaskPending: false,
            suggestedColors: null,
            isSuggestColorsPending: false,
            selectedSurface: null,
            selectedColor: "#4482F5",
            recentColors: [],
            enhancedImages: {},
        }),
}));
