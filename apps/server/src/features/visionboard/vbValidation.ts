import { sValidator } from "@hono/standard-validator";
import * as v from "valibot";

// =========================================
// Validation Error Handler & Middleware
// =========================================

export const vbValidator = (schema: any) => {
    return sValidator("json", schema, (result, c) => {
        if (!result.success) {
            return c.json(
                {
                    error: "Validation Error: VisionBoard",
                    details: result.error,
                },
                400,
            );
        }
    });
};

// =========================================
// Validation Schemas
// =========================================
/* New VisionBoard */
export const ValidationVbImageMeta = v.object({
    id: v.string(),
    name: v.string(),
    type: v.string(),
    uri: v.string(),
    x: v.number(),
    y: v.number(),
    width: v.number(),
    height: v.number(),
    rotation: v.number(),
    zIndex: v.number(),
});
export const ValidationNewVbSchemaRoomTypeIds = v.array(v.string());
export const ValidationNewVbSchemaScreenshot = v.object({
    uri: v.string(),
    name: v.string(),
    type: v.string(),
});
export type NewVbInput = {
    images: v.InferOutput<typeof ValidationVbImageMeta>[];
    roomTypeIds: v.InferOutput<typeof ValidationNewVbSchemaRoomTypeIds>;
    screenshot: v.InferOutput<typeof ValidationNewVbSchemaScreenshot>;
};

/* Updated VisionBoard */
export const ValidationUpdatedVb = v.object({
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    font: v.optional(v.string()),
    screenshotPath: v.optional(v.string()),
    screenshotFile: v.optional(
        v.object({
            uri: v.string(),
            name: v.string(),
            type: v.string(),
        }),
    ),
    colors: v.optional(
        v.object({
            update: v.optional(
                v.array(
                    v.object({
                        id: v.string(),
                        dominant: v.boolean(),
                        hexCode: v.string(),
                    }),
                ),
            ),
            insert: v.optional(
                v.array(
                    v.object({
                        dominant: v.boolean(),
                        hexCode: v.string(),
                    }),
                ),
            ),
            delete: v.optional(v.array(v.string())), // Array of color IDs to delete
        }),
    ),
    images: v.optional(
        v.object({
            update: v.optional(
                v.array(
                    v.object({
                        id: v.string(),
                        x: v.number(),
                        y: v.number(),
                        width: v.number(),
                        height: v.number(),
                        rotation: v.number(),
                        zIndex: v.number(),
                    }),
                ),
            ),
            insert: v.optional(
                v.array(
                    v.object({
                        x: v.number(),
                        y: v.number(),
                        width: v.number(),
                        height: v.number(),
                        rotation: v.number(),
                        zIndex: v.number(),
                    }),
                ),
            ),
            delete: v.optional(v.array(v.string())), // Array of image IDs to delete
        }),
    ),
    keywords: v.optional(
        v.object({
            update: v.optional(
                v.array(
                    v.object({
                        id: v.string(),
                        keyword: v.string(),
                        x: v.number(),
                        y: v.number(),
                        fontSize: v.number(),
                        rotation: v.number(),
                        zIndex: v.number(),
                    }),
                ),
            ),
            insert: v.optional(
                v.array(
                    v.object({
                        keyword: v.string(),
                        x: v.number(),
                        y: v.number(),
                        fontSize: v.number(),
                        rotation: v.number(),
                        zIndex: v.number(),
                    }),
                ),
            ),
            delete: v.optional(v.array(v.string())), // Array of keyword IDs to delete
        }),
    ),
    imagePaths: v.optional(v.array(v.string())),
    selectedRoomTypeIds: v.optional(v.array(v.string())),
    newRoomTypeNames: v.optional(v.array(v.string())),
});

export type UpdatedVbInput = v.InferOutput<typeof ValidationUpdatedVb>;

// --------------------------
// Analysis Result
// --------------------------
export const VBAnalysisTypeList = [
    "colors",
    "keywords",
    "title",
    "all",
    "description",
] as const;
export type AnalysisType = "colors" | "keywords" | "title" | "all" | "description";
export type ColorsResult = {
    colors: { dominant: boolean; hexCode: string }[];
};

export type KeywordsResult = {
    keywords: string[];
    font: string;
};

export type TitleResult = {
    title: string;
};

export type AllResult = ColorsResult & KeywordsResult & TitleResult;

export const ColorSchema = v.object({
    dominant: v.boolean(),
    hexCode: v.string(),
});
export type Color = v.InferOutput<typeof ColorSchema>;

export const ColorsResultSchema = v.object({
    colors: v.array(ColorSchema),
});

export const KeywordsResultSchema = v.object({
    keywords: v.array(v.string()),
    font: v.string(),
});

export const TitleResultSchema = v.object({
    title: v.string(),
});

export const AllResultSchema = v.object({
    colors: v.array(ColorSchema),
    keywords: v.array(v.string()),
    title: v.string(),
    font: v.string(),
});

// --------------------------
// Preset StyleBoard Creation Payload
// --------------------------
export type PresetColor = {
    id: string | null;
    dominant: boolean;
    hexCode: string;
};

export type PresetKeyword = {
    id: string;
    vbId: string;
    keyword: string;
    fontSize: number;
    rotation: number;
    x: number;
    y: number;
    zIndex: number;
};
