import { create } from "zustand";

type OcclusionMode = "peopleOnly" | "depthBased";

type ARDevState = {
    useARPlaneSelector: boolean;
    occlusionMode: OcclusionMode;
    toggleARPlaneSelector: () => void;
    setOcclusionMode: (mode: OcclusionMode) => void;
};

export const useARDevStore = create<ARDevState>()((set) => ({
    useARPlaneSelector: false,
    occlusionMode: "peopleOnly",
    toggleARPlaneSelector: () =>
        set((state) => ({ useARPlaneSelector: !state.useARPlaneSelector })),
    setOcclusionMode: (mode) => set({ occlusionMode: mode }),
}));
