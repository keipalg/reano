import * as v from "valibot";
import {
    ALLOWED_IMAGE_TYPES,
    ALLOWED_VIDEO_TYPES,
    MAX_IMAGE_SIZE,
    MAX_VIDEO_SIZE,
} from "../../constants/fileConstants.js";

// =========================================
// Request Parameter Validation Schemas for AR Routes
// =========================================

export const modelParamsSchema = v.object({
    modelId: v.pipe(v.string(), v.uuid()),
});

export const screenshotParamsSchema = v.object({
    screenshotId: v.pipe(v.string(), v.uuid()),
});

export const videoParamsSchema = v.object({
    videoId: v.pipe(v.string(), v.uuid()),
});

export const sceneParamsSchema = v.object({
    sceneId: v.pipe(v.string(), v.uuid()),
});

// =========================================
// Request Body Validation Schemas for AR Routes
// =========================================

export const sceneSchema = v.object({
    title: v.pipe(v.string(), v.minLength(1), v.maxLength(255)),
    roomType: v.optional(v.pipe(v.string(), v.uuid())),
    thumbnailPath: v.optional(v.pipe(v.string(), v.maxLength(1000))),
    vbId: v.optional(v.pipe(v.string(), v.uuid())),
});

export const postScreenshotSchema = v.object({
    sceneId: v.pipe(v.string(), v.uuid()),
    thumbnailPath: v.optional(v.pipe(v.string(), v.maxLength(1000))),
    file: v.pipe(
        v.custom<File>((file) => file instanceof File, "Data must be a file"),
        v.check(
            (file) => file.size <= MAX_IMAGE_SIZE,
            `File size must be less than ${MAX_IMAGE_SIZE / 1024 / 1024}MB`,
        ),
        v.check(
            (file) => ALLOWED_IMAGE_TYPES.includes(file.type),
            "Invalid file type",
        ),
    ),
});

export const postVideoSchema = v.object({
    sceneId: v.pipe(v.string(), v.uuid()),
    file: v.pipe(
        v.custom<File>((file) => file instanceof File, "Data must be a file"),
        v.check(
            (file) => file.size <= MAX_VIDEO_SIZE,
            `File size must be less than ${MAX_VIDEO_SIZE / 1024 / 1024}MB`,
        ),
        v.check(
            (file) => ALLOWED_VIDEO_TYPES.includes(file.type),
            "Invalid file type",
        ),
    ),
});

export const postSceneThumbnailSchema = v.object({
    file: v.pipe(
        v.custom<File>((file) => file instanceof File, "Data must be a file"),
        v.check(
            (file) => file.size <= MAX_IMAGE_SIZE,
            `File size must be less than ${MAX_IMAGE_SIZE / 1024 / 1024}MB`,
        ),
        v.check(
            (file) => ALLOWED_IMAGE_TYPES.includes(file.type),
            "Invalid file type",
        ),
    ),
});

// Schema for a single placed furniture item
const placedFurnitureItemSchema = v.object({
    skuId: v.pipe(v.string(), v.uuid()),
    positionX: v.number(),
    positionY: v.number(),
    positionZ: v.number(),
    rotationX: v.number(),
    rotationY: v.number(),
    rotationZ: v.number(),
    scale: v.number(),
});

// Schema for saving placed furniture to a scene
export const postPlacedFurnitureSchema = v.object({
    items: v.array(placedFurnitureItemSchema),
});
