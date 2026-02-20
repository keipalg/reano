import { Hono } from "hono";
import * as v from "valibot";
import { sValidator } from "@hono/standard-validator";
import {
    modelParamsSchema,
    screenshotParamsSchema,
    videoParamsSchema,
    sceneParamsSchema,
    postScreenshotSchema,
    postVideoSchema,
    postSceneThumbnailSchema,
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
    .get("/scene", async (c) => {
        const userId = getUserInfo(c)!.id;
        try {
            const scenes = await arService.getScenesForUser(userId);
            return c.json(scenes);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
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
    })
    /**
     * Get a signed URL for a scene thumbnail.
     */
    .get(
        "/scene/:sceneId/thumbnail",
        validateParams(sceneParamsSchema),
        async (c) => {
            const { sceneId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof sceneParamsSchema>;
            const userId = getUserInfo(c)!.id;

            try {
                // Verify scene belongs to user
                const scene = await arService.getScene(sceneId, userId);
                if (!scene) {
                    return c.json({ error: "Scene not found" }, 404);
                }

                const result = await arService.getSceneThumbnailSignedUrl(sceneId);
                if (!result) {
                    return c.json({ error: "No thumbnail found" }, 404);
                }

                return c.json(result);
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Upload a thumbnail for a scene.
     */
    .post(
        "/scene/:sceneId/thumbnail",
        validateParams(sceneParamsSchema),
        sValidator("form", postSceneThumbnailSchema),
        async (c) => {
            const { sceneId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof sceneParamsSchema>;
            const { file } = c.req.valid("form");
            const userId = getUserInfo(c)!.sub;

            try {
                // Verify scene belongs to user
                const scene = await arService.getScene(sceneId, userId);
                if (!scene) {
                    return c.json({ error: "Scene not found" }, 404);
                }

                const buffer = Buffer.from(await file!.arrayBuffer());
                const res = await arService.uploadSceneThumbnail(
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
    );

export default arRoute;
