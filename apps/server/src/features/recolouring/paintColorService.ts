import * as colorDiff from "color-diff";
import type { RGBColor } from "color-diff";
import { paintColorTable, type PaintColor } from "@reano/db";
import { db } from "../../util/dbClient.js";
import { openai, OPENAI_MINI_MODEL } from "../../util/openai.js";

let cache: PaintColor[] | null = null;

/**
 * Get the cached paint colors from the database.
 * @returns An array of PaintColor objects representing the Sherwin-Williams paint colors.
 */
async function getPaintColorCache(): Promise<PaintColor[]> {
    if (cache !== null) return cache;
    cache = await db.select().from(paintColorTable);
    console.log("[PaintColorCache] Loaded paint colors from DB:", cache.length);
    return cache;
}

export { getPaintColorCache };

// DeltaE 2000: 0 = identical, ~1 = just noticeable, ~10 = clearly different.
const DELTA_E_THRESHOLD = 10;

export type PaintColorMatch = {
    brand: string;
    name: string;
    code: string | null;
    hex: string;
    aiGenerated: boolean;
};

function hexToRgb(hex: string): RGBColor {
    const h = hex.replace("#", "");
    return {
        R: parseInt(h.slice(0, 2), 16),
        G: parseInt(h.slice(2, 4), 16),
        B: parseInt(h.slice(4, 6), 16),
    };
}

/**
 * Match a hex color to the closest Sherwin-Williams paint.
 * @param hex - The hex color to match (e.g. "#C4A882").
 * @returns The closest SW paint color, with brand, name, code, hex, and whether AI generated it.
 */
export async function matchPaintColor(hex: string): Promise<PaintColorMatch> {
    const colors = await getPaintColorCache();
    if (colors.length === 0) {
        console.warn(
            "[PaintColorService] Paint color cache is empty — falling back to AI",
        );
        return matchWithAI(hex);
    }

    const target = hexToRgb(hex);
    const palette: RGBColor[] = colors.map((c) => ({ R: c.r, G: c.g, B: c.b }));

    const closestRgb = colorDiff.closest(target, palette);
    const targetLab = colorDiff.rgb_to_lab(target);
    const closestLab = colorDiff.rgb_to_lab(closestRgb);
    const distance = colorDiff.diff(targetLab, closestLab);
    const closestIdx = palette.indexOf(closestRgb);
    const match = colors[closestIdx];

    if (distance <= DELTA_E_THRESHOLD && match) {
        console.log(
            `[PaintColorService] DB match for ${hex}: "${match.name}" (ΔE=${distance.toFixed(2)})`,
        );
        return {
            brand: match.brand,
            name: match.name,
            code: match.code ?? null,
            hex: `#${match.hex}`,
            aiGenerated: false,
        };
    }

    console.log(
        `[PaintColorService] No close DB match for ${hex} (ΔE=${distance.toFixed(2)}) — using AI`,
    );
    return matchWithAI(hex);
}

/**
 * Ask AI to identify the closest Sherwin-Williams paint for a hex color.
 * Used when no close DB match is found.
 * @param hex The hex color to match (e.g., "#aabbcc").
 * @returns A PaintColorMatch with AI-generated name and code.
 */
async function matchWithAI(hex: string): Promise<PaintColorMatch> {
    const res = await openai.chat.completions.create({
        model: OPENAI_MINI_MODEL,
        messages: [
            {
                role: "system",
                content:
                    "You are a Sherwin-Williams paint color lookup assistant. Return only JSON.",
            },
            {
                role: "user",
                content: `Return the closest Sherwin-Williams paint color for this hex. Output format: {"name":"<color name>","code":"SW-XXXX"} HEX: ${hex}`,
            },
        ],
        response_format: { type: "json_object" },
    });

    const content = res.choices[0]?.message?.content;
    if (!content) throw new Error("AI paint match returned no content");

    const parsed = JSON.parse(content) as { name: string; code: string };
    const hexClean = hex.replace("#", "").toLowerCase();
    const { R, G, B } = hexToRgb(hex);

    const inserted = await db
        .insert(paintColorTable)
        .values({
            brand: "Sherwin-Williams",
            name: `~${parsed.name}`,
            code: parsed.code ? `~${parsed.code}` : null,
            hex: hexClean,
            r: R,
            g: G,
            b: B,
        })
        .onConflictDoNothing()
        .returning();

    if (inserted[0] && cache) {
        cache.push(inserted[0]);
    }

    return {
        brand: "Sherwin-Williams",
        name: `~${parsed.name}`,
        code: parsed.code ? `~${parsed.code}` : null,
        hex,
        aiGenerated: true,
    };
}
