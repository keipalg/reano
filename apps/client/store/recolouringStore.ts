import { create } from "zustand";

export const DEFAULT_COLOR = "#FFC1C1";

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
    selectedColor: string | null;
    recentColors: string[];
    // Keyed by `${colorHex}_${surface}` so polished results persist when the
    // user switches colors and comes back.
    enhancedImages: Record<string, { url: string; tempPath: string }>;
    setImageUri: (uri: string) => void;
    setImageMimeType: (mimeType: string) => void;
    setMasks: (masks: Masks) => void;
    setIsMasksPending: (pending: boolean) => void;
    setIsSuggestColorsPending: (pending: boolean) => void;
    applyColorSuggestions: (colors: string[]) => void;
    setSelectedSurface: (surface: Surface) => void;
    setSelectedColor: (color: string | null) => void;
    setRecentColors: (colors: string[]) => void;
    setEnhancedImage: (
        colorHex: string,
        surface: Surface,
        url: string,
        tempPath: string,
    ) => void;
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
    selectedColor: null,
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
    setEnhancedImage: (colorHex, surface, url, tempPath) =>
        set((state) => ({
            enhancedImages: {
                ...state.enhancedImages,
                [`${colorHex}_${surface}`]: { url, tempPath },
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
            selectedColor: DEFAULT_COLOR,
            recentColors: [],
            enhancedImages: {},
        }),
}));
