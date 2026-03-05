import { create } from "zustand";

type SpotlightMeasurements = {
    x: number;
    y: number;
    width: number;
    height: number;
};

export type TooltipContent = {
    title?: string;
    text: string;
};

export type SpotlightOptions = {
    borderRadius?: number;
};

type SpotlightStore = {
    isVisible: boolean;
    measurements: SpotlightMeasurements | null;
    content: TooltipContent;
    options: SpotlightOptions;
    show: (
        measurements: SpotlightMeasurements,
        content: TooltipContent,
        options?: SpotlightOptions,
    ) => void;
    hide: () => void;
};

export const useSpotlightStore = create<SpotlightStore>((set) => ({
    isVisible: false,
    measurements: null,
    content: { text: "" },
    options: {},
    show: (measurements, content, options = {}) =>
        set({ isVisible: true, measurements, content, options }),
    hide: () => set({ isVisible: false }),
}));
