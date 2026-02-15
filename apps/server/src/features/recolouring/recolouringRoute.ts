import { Hono } from "hono";
import { sValidator } from "@hono/standard-validator";
import {
    generateMasksSchema,
    enhanceImageSchema,
    suggestColorsSchema,
} from "./recolouringValidation.js";
import { RecolouringService } from "./recolouringService.js";
import { RecolouringError } from "./recolouringError.js";
import { getUserInfo } from "../../util/user.js";

const recolouringRoute = new Hono();
const recolouringService = new RecolouringService();

/**
 * POST /api/recolouring/generate-masks
 * Generate wall and floor segmentation masks from an image.
 * Body: FormData with either "file" or "imageUrl" (at least one required)
 *   - "file": used when the user selects a photo from their local device
 *   - "imageUrl": used when the image already exists in the app (e.g. a saved S3 URL)
 * Response: { masks: { wall: string | null, floor: string | null } }
 */
recolouringRoute.post(
    "/generate-masks",
    sValidator("form", generateMasksSchema),
    async (c) => {
        const { file, imageUrl } = c.req.valid("form");

        try {
            const masks = await recolouringService.generateMasks(
                file ?? imageUrl!,
            );
            return c.json({ masks });
        } catch (e: any) {
            if (e instanceof RecolouringError) {
                return c.json({ error: e.message }, 422);
            }
            return c.json({ error: e.message }, 500);
        }
    },
);

/**
 * POST /api/recolouring/enhance-image
 * Apply a colour to a specific area (wall or floor) of an image and return a preview URL.
 * Body: FormData with "file", "colorHex", and "area" fields
 *   - "file": the user always uploads directly from their device (not an app-stored image with a URL)
 * Response: { tempPath: string, url: string }
 *   - "tempPath": the S3 key of the temp file, passed to the "recoloured-image" service to save permanently
 *   - "url": a signed URL valid for 1 hour so the client can preview the result immediately
 */
recolouringRoute.post(
    "/enhance-image",
    sValidator("form", enhanceImageSchema),
    async (c) => {
        const { file, colorHex, area } = c.req.valid("form");
        const userId = getUserInfo(c)?.sub ?? "dev-user";

        try {
            const result = await recolouringService.enhanceImage(
                file,
                colorHex,
                area,
                userId,
            );
            return c.json(result);
        } catch (e: any) {
            if (e instanceof RecolouringError) {
                return c.json({ error: e.message }, 502);
            }
            return c.json({ error: e.message }, 500);
        }
    },
);

/**
 * POST /api/recolouring/suggest-colors
 * Suggest a palette of colours based on the dominant tones in an image.
 * Body: FormData with "file" field
 *   - "file": the user always uploads directly from their device (not an app-stored image with a URL)
 * Response: { colors: string[] } — 5 suggested hex colors
 */
recolouringRoute.post(
    "/suggest-colors",
    sValidator("form", suggestColorsSchema),
    async (c) => {
        const { file, imageUrl } = c.req.valid("form");

        try {
            const suggestions = await recolouringService.suggestColors(
                file ?? imageUrl!,
            );
            return c.json(suggestions);
        } catch (e: any) {
            if (e instanceof RecolouringError) {
                return c.json({ error: e.message }, 502);
            }
            return c.json({ error: e.message }, 500);
        }
    },
);

export default recolouringRoute;
