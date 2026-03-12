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
 * Signed URL expiry time in seconds (1 hour).
 * Used consistently across all services when generating presigned S3 URLs.
 */
export const SIGNED_URL_EXPIRY_SECONDS = 60 * 60;

/**
 * Timeout in milliseconds for signed URL generation requests.
 * Falls back to the raw storage path if the signing call exceeds this limit.
 */
export const SIGNED_URL_TIMEOUT_MS = 5_000;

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

/**
 * Directory for storing recoloured images.
 */
export const RECOLOURED_IMAGES_DIR = "recoloured-images";

/**
 * Directory for storing scene thumbnails.
 */
export const SCENE_THUMBNAILS_DIR = "scene_thumbnails";

/**
 * Directory for storing style board images and screenshots.
 */
export const STYLE_BOARD_IMAGES_DIR = "style-board-images";
export const STYLE_BOARD_SCREENSHOTS_DIR = "style-board-screenshots";

/**
 * Directory for storing profile photos.
 */
export const PROFILE_PHOTOS_DIR = "profile-photos";

/**
 * Temporary directory for recoloured images pending user save.
 * Files here are cleaned up automatically by an S3 lifecycle rule.
 *
 * TODO: Configure an S3 lifecycle rule on this prefix to expire objects after 24 hours.
 *       In the AWS console: Bucket → Management → Lifecycle rules → Add rule
 *       Prefix: recolouring/temp/  |  Action: Expire current versions  |  Days: 1
 *
 * Note: When the user decides to save, the "recoloured-image" service will copy
 *       the file from this temp path to its permanent location and record it in the DB.
 */
export const RECOLOURING_TEMP_DIR = "recolouring/temp";
