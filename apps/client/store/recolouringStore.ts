import { create } from "zustand";

type Masks = {
    wall: string | null;
    floor: string | null;
};

type RecolouringState = {
    imageUri: string | null;
    masks: Masks | null;
    isMaskPending: boolean;
    setImageUri: (uri: string) => void;
    setMasks: (masks: Masks) => void;
    setIsMasksPending: (pending: boolean) => void;
    reset: () => void;
};

export const useRecolouringStore = create<RecolouringState>()((set) => ({
    imageUri: null,
    masks: null,
    isMaskPending: false,
    setIsMasksPending: (pending) => set({ isMaskPending: pending }),
    setImageUri: (uri) => set({ imageUri: uri }),
    setMasks: (masks) => set({ masks }),
    reset: () => set({ imageUri: null, masks: null, isMaskPending: false }),
}));
