import { create } from "zustand";

export const DEFAULT_COLOR = "#FF0000";

type Masks = {
    wall: string | null;
    floor: string | null;
};

export type Surface = "wall" | "floor";

type RecolouringState = {
    imageUri: string | null;
    imageMimeType: string | null;
    sceneId: string | null;
    masks: Masks | null;
    isMaskPending: boolean;
    isMaskError: boolean;
    suggestedColors: string[] | null;
    isSuggestColorsPending: boolean;
    selectedSurface: Surface | null;
    selectedColor: string | null;
    recentColors: string[];
    // Colors the user manually picked via the color picker (not from suggestions or boards).
    manualColors: string[];
    // Keyed by `${colorHex}_${surface}` so polished results persist when the
    // user switches colors and comes back.
    enhancedImages: Record<string, { url: string; tempPath: string }>;
    setImageUri: (uri: string) => void;
    setImageMimeType: (mimeType: string) => void;
    setSceneId: (sceneId: string | null) => void;
    setMasks: (masks: Masks) => void;
    setIsMasksPending: (pending: boolean) => void;
    setIsMaskError: (error: boolean) => void;
    setIsSuggestColorsPending: (pending: boolean) => void;
    applyColorSuggestions: (colors: string[]) => void;
    setSelectedSurface: (surface: Surface) => void;
    setSelectedColor: (color: string | null) => void;
    setRecentColors: (colors: string[]) => void;
    addManualColor: (hex: string) => void;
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
    sceneId: null,
    masks: null,
    isMaskPending: false,
    suggestedColors: null,
    isSuggestColorsPending: false,
    selectedSurface: null,
    selectedColor: null,
    recentColors: [],
    manualColors: [],
    enhancedImages: {},
    isMaskError: false,
    setIsMasksPending: (pending) => set({ isMaskPending: pending }),
    setIsMaskError: (error) => set({ isMaskError: error }),
    setImageUri: (uri) => set({ imageUri: uri }),
    setImageMimeType: (mimeType) => set({ imageMimeType: mimeType }),
    setSceneId: (sceneId) => set({ sceneId }),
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
    addManualColor: (hex) =>
        set((state) => {
            const without = state.manualColors.filter((c) => c !== hex);
            return { manualColors: [hex, ...without].slice(0, 5) };
        }),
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
            sceneId: null,
            masks: null,
            isMaskPending: false,
            isMaskError: false,
            suggestedColors: null,
            isSuggestColorsPending: false,
            selectedSurface: null,
            selectedColor: DEFAULT_COLOR,
            recentColors: [],
            manualColors: [],
            enhancedImages: {},
        }),
}));
