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
    postPlacedFurnitureSchema,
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
    .get("/scene/:sceneId", validateParams(sceneParamsSchema), async (c) => {
        const { sceneId } = (c as any).get("validatedParams") as v.InferOutput<
            typeof sceneParamsSchema
        >;
        const userId = getUserInfo(c)!.id;

        try {
            const scene = await arService.getScene(sceneId, userId);
            if (!scene) {
                return c.json({ error: "Scene not found" }, 404);
            }
            return c.json(scene);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * Create a new AR scene.
     */
    .post("/scene", sValidator("json", sceneSchema), async (c) => {
        const body = c.req.valid("json");
        const userId = getUserInfo(c)!.id;

        try {
            const scene = await arService.createScene(userId, body);
            return c.json(scene);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })
    /**
     * Delete a scene and all its related screenshots/videos.
     */
    .delete("/scene/:sceneId", validateParams(sceneParamsSchema), async (c) => {
        const { sceneId } = (c as any).get("validatedParams") as v.InferOutput<
            typeof sceneParamsSchema
        >;
        const userId = getUserInfo(c)!.id;

        try {
            const result = await arService.deleteScene(sceneId, userId);
            return c.json(result);
        } catch (e: any) {
            return c.json({ error: e.message }, 500);
        }
    })

    /**
     * GET /api/ar/screenshot
     * List all screenshots (image type only) across all scenes for the authenticated user.
     * Response: { screenshots: { id, sceneId, type, path, url, createdAt }[] }
     */
    .get("/screenshot", async (c) => {
        const userId = getUserInfo(c)!.id;
        try {
            const screenshots = await arService.getAllScreenshotsForUser(userId);
            return c.json({ screenshots });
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
            const { sceneId, thumbnailPath, file } = c.req.valid("form");
            const userId = getUserInfo(c)!.sub;

            try {
                const buffer = Buffer.from(await file!.arrayBuffer());
                const res = await arService.saveScreenshot(
                    userId,
                    sceneId,
                    buffer,
                    file!.type,
                    file!.name.split(".").pop()!,
                    thumbnailPath,
                );
                return c.json(res);
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Get all screenshots for a scene.
     */
    .get(
        "/scene/:sceneId/screenshots",
        validateParams(sceneParamsSchema),
        async (c) => {
            const { sceneId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof sceneParamsSchema>;
            const userId = getUserInfo(c)!.id;

            try {
                const scene = await arService.getScene(sceneId, userId);
                if (!scene) {
                    return c.json({ error: "Scene not found" }, 404);
                }

                const screenshots =
                    await arService.getScreenshotsBySceneId(sceneId);
                return c.json({ screenshots });
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Get all videos for a scene.
     */
    .get(
        "/scene/:sceneId/videos",
        validateParams(sceneParamsSchema),
        async (c) => {
            const { sceneId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof sceneParamsSchema>;
            const userId = getUserInfo(c)!.id;

            try {
                const scene = await arService.getScene(sceneId, userId);
                if (!scene) {
                    return c.json({ error: "Scene not found" }, 404);
                }

                const videos = await arService.getVideosBySceneId(sceneId);
                return c.json({ videos });
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Delete a screenshot.
     */
    .delete(
        "/screenshot/:screenshotId",
        validateParams(screenshotParamsSchema),
        async (c) => {
            const { screenshotId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof screenshotParamsSchema>;
            const userId = getUserInfo(c)!.sub;

            try {
                await arService.deleteScreenshot(screenshotId, userId);
                return c.json({ success: true });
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

                const result =
                    await arService.getSceneThumbnailSignedUrl(sceneId);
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
    )
    /**
     * Get all placed furniture for a scene.
     */
    .get(
        "/scene/:sceneId/placed-furniture",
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

                const furniture =
                    await arService.getPlacedFurnitureBySceneId(sceneId);
                return c.json({ furniture });
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Save placed furniture for a scene (replaces existing).
     */
    .post(
        "/scene/:sceneId/placed-furniture",
        validateParams(sceneParamsSchema),
        sValidator("json", postPlacedFurnitureSchema),
        async (c) => {
            const { sceneId } = (c as any).get(
                "validatedParams",
            ) as v.InferOutput<typeof sceneParamsSchema>;
            const { items } = c.req.valid("json");
            const userId = getUserInfo(c)!.id;

            try {
                // Verify scene belongs to user
                const scene = await arService.getScene(sceneId, userId);
                if (!scene) {
                    return c.json({ error: "Scene not found" }, 404);
                }

                const result = await arService.savePlacedFurniture(
                    sceneId,
                    items,
                );
                return c.json(result);
            } catch (e: any) {
                return c.json({ error: e.message }, 500);
            }
        },
    )
    /**
     * Upload a scene thumbnail before scene creation.
     */
    .post("/scene-thumbnail", sValidator("form", postSceneThumbnailSchema), async (c) => {
        const { file } = c.req.valid("form");
        const userId = getUserInfo(c)!.sub;

        try {
            const buffer = Buffer.from(await file!.arrayBuffer());
            const res = await arService.uploadSceneThumbnailPreCreate(
                userId,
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
