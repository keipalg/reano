/**
 * OpenAI images.edit always returns a square image at this fixed resolution.
 * Used to scale letterbox offsets when cropping the result back to the original aspect ratio.
 */
export const OPENAI_OUTPUT_SIZE = 1024;

/**
 * Segmentation surface labels returned by SegFormer.
 */
export const SEGMENTATION_LABELS = {
    WALL: "wall",
    FLOOR: "floor",
} as const;

/**
 * Number of color suggestions returned by the suggest-colors endpoint.
 */
export const COLOR_SUGGESTION_COUNT = 5;
