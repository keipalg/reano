import { create } from "zustand";

export type SpotlightMeasurements = {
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
    secondaryBorderRadius?: number;
    offsetX?: number;
    offsetY?: number;
    /** Where to render the tooltip relative to the spotlight target. Defaults to "below". */
    tooltipPosition?: "above" | "below" | "left" | "right";
    /** Override the tooltip width. Defaults to SIMPLE_TOOLTIP_WIDTH (228) for simple tooltips or target width for rich ones. */
    tooltipWidth?: number;
    /** Extra space around the spotlight cutout. Defaults to 8. */
    spotlightPadding?: number;
    /** Extra distance between the spotlight edge and the tooltip bubble, in the tooltip direction. */
    tooltipOffset?: number;
    /** Horizontal alignment of the tooltip bubble relative to the target. Defaults to "center". */
    tooltipAlign?: "center" | "right" | "left";
    /** Merge primary and secondary cutouts into one combined bounding-box rect. */
    mergeHighlights?: boolean;
};

export type ExtraFunctions = {
    beforeShow?: () => void | Promise<void>;
    afterShow?: () => void | Promise<void>;
    beforeHide?: () => void | Promise<void>;
    afterHide?: () => void | Promise<void>;
};

type SpotlightStore = {
    isVisible: boolean;
    measurements: SpotlightMeasurements | null;
    secondaryMeasurements: SpotlightMeasurements | null;
    content: TooltipContent;
    options: SpotlightOptions & ExtraFunctions;
    show: (
        measurements: SpotlightMeasurements,
        content: TooltipContent,
        options?: SpotlightOptions,
        secondaryMeasurements?: SpotlightMeasurements,
    ) => void;
    hide: () => void;
};

export const useSpotlightStore = create<SpotlightStore>((set) => ({
    isVisible: false,
    measurements: null,
    secondaryMeasurements: null,
    content: { text: "" },
    options: {},
    show: (measurements, content, options = {}, secondaryMeasurements) =>
        set({
            isVisible: true,
            measurements,
            content,
            options,
            secondaryMeasurements: secondaryMeasurements ?? null,
        }),
    hide: () => set({ isVisible: false, secondaryMeasurements: null }),
}));
