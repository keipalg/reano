/**
 * Allowed image types for upload.
 */
export const ALLOWED_IMAGE_TYPES = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
];

/**
 * Allowed video types for upload.
 */
export const ALLOWED_VIDEO_TYPES = [
    "video/mp4",
    "video/quicktime",
    "video/webm",
    "video/mov",
];

/**
 * Maximum image size in bytes (10MB).
 */
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

/**
 * Maximum video size in bytes (100MB).
 */
export const MAX_VIDEO_SIZE = 100 * 1024 * 1024;

/**
 * Directory for storing 3d model files.
 */
export const MODEL_DIR = "models";

/**
 * Directory for storing screenshots.
 */
export const SCREENSHOT_DIR = "screenshots";

/**
 * Directory for storing videos.
 */
export const VIDEO_DIR = "videos";
