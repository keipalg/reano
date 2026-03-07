import * as v from "valibot";

export const matchPaintColorSchema = v.object({
    hex: v.pipe(
        v.string(),
        v.regex(
            /^#[0-9a-fA-F]{6}$/,
            "hex must be a valid 6-digit hex color (e.g. #C4A882)",
        ),
    ),
});
