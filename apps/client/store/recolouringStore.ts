import { create } from "zustand";

type RecolouringState = {
    imageUri: string | null;
    setImageUri: (uri: string) => void;
    reset: () => void;
};

export const useRecolouringStore = create<RecolouringState>()((set) => ({
    imageUri: null,
    setImageUri: (uri) => set({ imageUri: uri }),
    reset: () => set({ imageUri: null }),
}));
