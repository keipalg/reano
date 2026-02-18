import * as v from "valibot";
import {
    ALLOWED_IMAGE_TYPES,
    MAX_IMAGE_SIZE,
} from "../../constants/fileConstants.js";

// =========================================
// Request Body Validation Schemas for Recolouring Routes
// =========================================

const fileSchema = v.pipe(
    v.custom<File>((file) => file instanceof File, "Data must be a file"),
    v.check(
        (file) => file.size <= MAX_IMAGE_SIZE,
        `File size must be less than ${MAX_IMAGE_SIZE / 1024 / 1024}MB`,
    ),
    v.check(
        (file) => ALLOWED_IMAGE_TYPES.includes(file.type),
        "Invalid file type",
    ),
);

export const generateMasksSchema = v.pipe(
    v.object({
        file: v.optional(fileSchema),
        imageUrl: v.optional(v.pipe(v.string(), v.minLength(1))),
    }),
    v.check(
        ({ file, imageUrl }) => !!file || !!imageUrl,
        "Either a file or an imageUrl is required",
    ),
);

export const enhanceImageSchema = v.object({
    file: fileSchema,
    colorHex: v.pipe(
        v.string(),
        v.regex(
            /^#[0-9a-fA-F]{6}$/,
            "colorHex must be a valid hex color (e.g., #ffbbfc)",
        ),
    ),
    area: v.picklist(["wall", "floor"], "area must be 'wall' or 'floor'"),
});

export const suggestColorsSchema = v.pipe(
    v.object({
        file: v.optional(fileSchema),
        imageUrl: v.optional(v.pipe(v.string(), v.minLength(1))),
    }),
    v.check(
        ({ file, imageUrl }) => !!file || !!imageUrl,
        "Either a file or an imageUrl is required",
    ),
);
