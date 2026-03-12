import { create } from "zustand";

export type StoredScreenshot = {
    id: string;
    sceneId: string | null;
    url?: string;
    sceneTitle: string | null;
    createdAt: string;
};

interface ScreenshotState {
    screenshots: StoredScreenshot[];
    setScreenshots: (screenshots: StoredScreenshot[]) => void;
}

export const useScreenshotStore = create<ScreenshotState>((set) => ({
    screenshots: [],
    setScreenshots: (screenshots) => set({ screenshots }),
}));
