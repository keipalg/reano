import { sValidator } from "@hono/standard-validator";
import { Hono } from "hono";
import { matchPaintColorSchema } from "./paintColorValidation.js";
import { matchPaintColor } from "./paintColorService.js";

const paintColorsRoute = new Hono()
    /**
     * POST /api/paint-colors/match
     * Find the closest Sherwin-Williams paint color for a given hex.
     * Body: JSON { hex: string }  — e.g. { "hex": "#C4A882" }
     * Response: { brand, name, code, hex, aiGenerated }
     * Note: Color names and codes reference Sherwin-Williams products for informational purposes only.
     * This app is not affiliated with, endorsed by, or in partnership with Sherwin-Williams.
     * This is an academic project; any future commercial use would pursue proper licensing and brand partnerships.
     * Results are AI-assisted approximations and may not exactly match official SW colors.
     */
    .post("/match", sValidator("json", matchPaintColorSchema), async (c) => {
        const { hex } = c.req.valid("json");
        try {
            const match = await matchPaintColor(hex);
            return c.json(match);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    });

export default paintColorsRoute;
