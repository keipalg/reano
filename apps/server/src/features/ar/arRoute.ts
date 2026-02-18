import { Hono } from "hono";
import * as v from "valibot";
import { sValidator } from "@hono/standard-validator";
import {
    modelParamsSchema,
    screenshotParamsSchema,
    videoParamsSchema,
    postScreenshotSchema,
    postVideoSchema,
    sceneSchema,
} from "./arValidation.js";
import { getUserInfo } from "../../util/user.js";
import { validateParams } from "../../util/validateParams.js";
import { ArService } from "./arService.js";

const arService = new ArService();
const arRoute = new Hono()
    /**
     * Get a signed URL for a 3D model by its ID.
     */
    .get("/model/:modelId", validateParams(modelParamsSchema), async (c) => {
        const { modelId } = (c as any).get("validatedParams") as v.InferOutput<
            typeof modelParamsSchema
        >;

        try {
            const url = await arService.getSignedModelUrl(modelId);
            return c.json({ url });
        } catch (e: any) {
            return c.json({ error: e.message }, 404);
        }
    })
    /**
     * Create a new AR scene.
     */
    .post("/scene", sValidator("json", sceneSchema), async (c) => {
        const body = c.req.valid("json");
        const userId = getUserInfo(c)!.sub;

        try {
            const scene = await arService.createScene(userId, body);
            return c.json(scene);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * Get a signed URL for a screenshot by its ID.
     */
    .get(
        "/screenshot/:screenshotId",
        validateParams(screenshotParamsSchema),
        async (c) => {
            const { screenshotId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof screenshotParamsSchema>;

            try {
                const url =
                    await arService.getSignedScreenshotUrl(screenshotId);
                return c.json({ url });
            } catch (e: any) {
                return c.json({ error: e.message }, 404);
            }
        },
    )
    /**
     * Upload a screenshot.
     */
    .post(
        "/screenshot",
        sValidator("form", postScreenshotSchema),
        async (c) => {
            const { sceneId, file } = c.req.valid("form");
            const userId = getUserInfo(c)!.sub;

            try {
                const buffer = Buffer.from(await file!.arrayBuffer());
                const res = await arService.saveScreenshot(
                    userId,
                    sceneId,
                    buffer,
                    file!.type,
                    file!.name.split(".").pop()!,
                );
                return c.json(res);
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Get a signed URL for a video by its ID.
     */
    .get("/video/:videoId", validateParams(videoParamsSchema), async (c) => {
        const { videoId } = (c as any).get("validatedParams") as v.InferOutput<
            typeof videoParamsSchema
        >;

        try {
            const url = await arService.getSignedVideoUrl(videoId);
            return c.json({ url });
        } catch (e: any) {
            return c.json({ error: e.message }, 404);
        }
    })
    /**
     * Upload a video.
     */
    .post("/video", sValidator("form", postVideoSchema), async (c) => {
        const { sceneId, file } = c.req.valid("form");
        const userId = getUserInfo(c)!.sub;

        try {
            const buffer = Buffer.from(await file!.arrayBuffer());
            const res = await arService.saveVideo(
                userId,
                sceneId,
                buffer,
                file!.type,
                file!.name.split(".").pop()!,
            );
            return c.json(res);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    });

export default arRoute;
