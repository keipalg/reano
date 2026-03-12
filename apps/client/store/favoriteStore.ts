import { create } from "zustand";

interface FavoriteState {
    screenshotIds: Set<string>;
    recolouredImageIds: Set<string>;
    hydrate: (data: {
        screenshotIds: string[];
        recolouredImageIds: string[];
    }) => void;
    addFavorite: (type: "screenshot" | "recoloured-image", id: string) => void;
    removeFavorite: (
        type: "screenshot" | "recoloured-image",
        id: string,
    ) => void;
}

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
    screenshotIds: new Set(),
    recolouredImageIds: new Set(),

    hydrate: ({ screenshotIds, recolouredImageIds }) =>
        set({
            screenshotIds: new Set(screenshotIds),
            recolouredImageIds: new Set(recolouredImageIds),
        }),

    addFavorite: (type, id) => {
        if (type === "screenshot") {
            const next = new Set(get().screenshotIds);
            next.add(id);
            set({ screenshotIds: next });
        } else {
            const next = new Set(get().recolouredImageIds);
            next.add(id);
            set({ recolouredImageIds: next });
        }
    },

    removeFavorite: (type, id) => {
        if (type === "screenshot") {
            const next = new Set(get().screenshotIds);
            next.delete(id);
            set({ screenshotIds: next });
        } else {
            const next = new Set(get().recolouredImageIds);
            next.delete(id);
            set({ recolouredImageIds: next });
        }
    },
}));
