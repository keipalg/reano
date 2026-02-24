import { create } from "zustand";

type VisionBoardState = {
    selectedVisionBoardId: string | null;
    setSelectedVisionBoardId: (id: string | null) => void;
};

export const useVisionBoardStore = create<VisionBoardState>()((set) => ({
    selectedVisionBoardId: null,
    setSelectedVisionBoardId: (id) => set({ selectedVisionBoardId: id }),
}));
