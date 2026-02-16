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
export const ValidationNewVb = v.object({
    title: v.string(),
    description: v.string(),
    font: v.string(),
    screenshotPath: v.string(),
    colors: v.array(
        v.object({
            dominant: v.boolean(),
            hexCode: v.string(),
        }),
    ),
    images: v.array(
        v.object({
            imagePath: v.string(),
            x: v.number(),
            y: v.number(),
            width: v.number(),
            height: v.number(),
            rotation: v.number(),
            zIndex: v.number(),
        }),
    ),
    keywords: v.array(
        v.object({
            keyword: v.string(),
            x: v.number(),
            y: v.number(),
            fontSize: v.number(),
            rotation: v.number(),
            zIndex: v.number(),
        }),
    ),
    selectedRoomTypeIds: v.optional(v.array(v.string())),
    newRoomTypeNames: v.optional(v.array(v.string())),
});

export type NewVbInput = v.InferOutput<typeof ValidationNewVb>;

/* Updated VisionBoard */
export const ValidationUpdatedVb = v.object({
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    font: v.optional(v.string()),
    screenshotPath: v.optional(v.string()),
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
                        imagePath: v.string(),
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
                        imagePath: v.string(),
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
    selectedRoomTypeIds: v.optional(v.array(v.string())),
    newRoomTypeNames: v.optional(v.array(v.string())),
});

export type UpdatedVbInput = v.InferOutput<typeof ValidationUpdatedVb>;

/* VB analysis type */
export const VBAnalysisTypeList = [
    "colors",
    "keywords",
    "title",
    "all",
] as const;
export type AnalysisType = "colors" | "keywords" | "title" | "all";
