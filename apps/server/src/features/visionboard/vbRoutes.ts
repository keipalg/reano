import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import { VbService } from "./vbService.js";
import { VisionBoardError } from "./vbError.js";
import { RecommendationService } from "../furnitureList/recommendationService.js";
import {
    ValidationUpdatedVb,
    VBAnalysisTypeList,
    vbValidator,
    type AnalysisType,
    type NewVbInput,
    type UpdatedVbInput,
} from "./vbValidation.js";
import {
    STYLE_BOARD_IMAGES_DIR,
    STYLE_BOARD_SCREENSHOTS_DIR,
} from "../../constants/fileConstants.js";

const vbRoutes = new Hono()
    /**
     * Overview: Get a VisionBoard List
     * GET /api/visionboard
     * Body: None
     * Response: { visionBoardList }
     */
    .get("/", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        const vbService = new VbService(db);
        try {
            const vbList = await vbService.getVBList(payload.id);
            return c.json({ visionBoards: vbList });
        } catch (error) {
            console.error("Error retrieving VisionBoard list:", error);
            if (error instanceof VisionBoardError) {
                console.error(
                    "Error retrieving VisionBoard list:",
                    error.message,
                );
            }
            return c.json(
                { error: "Failed to retrieve VisionBoard list" },
                500,
            );
        }
    })
    /**
     * Overview: Get color palettes for all vision(style) boards for the user
     * Note: Vision Boards with empty color palettes will not be included in the response
     * GET /api/visionboard/colors
     * Body: None
     * Response: { boards: { id, title, colors: string[] }[] }
     */
    .get("/colors", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        const vbService = new VbService(db);
        try {
            const boards = await vbService.getVbColorPalettes(payload.id);
            return c.json({ boards });
        } catch (error) {
            if (error instanceof VisionBoardError) {
                console.error(
                    "Error retrieving VisionBoard color palettes:",
                    error.message,
                );
            }
            return c.json(
                { error: "Failed to retrieve VisionBoard color palettes" },
                500,
            );
        }
    })
    /**
     * Overview: Get a VisionBoard Detail
     * GET /api/visionboard/:id
     * :id - VisionBoard ID to retrieve
     * Body: None
     * Response: { visionBoard: { id, title, font, createdAt, updatedAt, colors: VbColor[], images: VbImage[], keywords: VbKeyword[] } }
     */
    .get("/:id", async (c) => {
        console.log(
            "Received request for VisionBoard detail with ID:",
            c.req.param("id"),
        ); // Debug log
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        const vbId = c.req.param("id");
        if (!vbId) {
            return c.json({ error: "VisionBoard ID is required" }, 400);
        }

        const vbService = new VbService(db);
        try {
            const vbDetail = await vbService.getVisionBoard(payload.id, vbId);
            return c.json({ visionBoard: vbDetail });
        } catch (error) {
            if (error instanceof VisionBoardError) {
                console.error(
                    "Error retrieving VisionBoard detail:",
                    error.message,
                );
            }
            return c.json(
                { error: "Failed to retrieve VisionBoard detail" },
                500,
            );
        }
    })
    /**
     * Overview: Post a new VisionBoard
     * POST /api/visionboard
     * Body:
     * Response: Newly created VisionBoard with details
     */
    .post("/", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        // Extract form data
        const formData = await c.req.formData();
        const imageFiles = formData.getAll("imageFiles") as File[];
        const metaList = JSON.parse(formData.get("meta") as string);
        const roomTypeIds = JSON.parse(formData.get("roomTypeIds") as string);
        const screenshotFile = formData.get("screenshotFile") as File;
        if (!screenshotFile || !(screenshotFile instanceof File)) {
            return c.json({ error: "Screenshot file is required" }, 400);
        }
        if (
            !imageFiles ||
            imageFiles.length === 0 ||
            !(imageFiles[0] instanceof File)
        ) {
            return c.json(
                { error: "At least one image file is required" },
                400,
            );
        }
        const vbService = new VbService(db);
        try {
            // Upload Images
            const imagePaths = await vbService.uploadImages(
                payload.id,
                imageFiles,
                "png",
                STYLE_BOARD_IMAGES_DIR,
            );

            // Upload Screenshot
            const screenshotPath = await vbService.uploadImages(
                payload.id,
                [screenshotFile],
                "png",
                STYLE_BOARD_SCREENSHOTS_DIR,
            );

            // Create VisionBoard record in DB
            const newVbDetail = await vbService.createVisionBoard(
                payload.id,
                screenshotPath[0],
                imagePaths,
                roomTypeIds,
                metaList,
            );

            // Background: first-pass recommendations immediately, then refine after description
            const recService = new RecommendationService(db);
            (async () => {
                try {
                    // First pass: generate recommendations now (no description yet — fast)
                    await recService.getRecommendations(newVbDetail.id);
                    console.log(
                        "[Background] First-pass recommendations saved for VB:",
                        newVbDetail.id,
                    );

                    // Second pass: generate description then re-run recommendations
                    if (newVbDetail.url) {
                        const descResult = await vbService.analyzeVb(
                            newVbDetail.url,
                            "description",
                        );
                        if (descResult.description) {
                            await vbService.updateVisionBoard(
                                payload.id,
                                newVbDetail.id,
                                {
                                    description: descResult.description,
                                },
                            );
                            console.log(
                                "[Background] Description saved for VB:",
                                newVbDetail.id,
                                "—",
                                descResult.description,
                            );
                            await recService.getRecommendations(newVbDetail.id);
                            console.log(
                                "[Background] Second-pass recommendations saved for VB:",
                                newVbDetail.id,
                            );
                        }
                    }
                } catch (err) {
                    console.error(
                        "Failed background generation for new VB:",
                        err,
                    );
                }
            })();

            return c.json(newVbDetail);
        } catch (error) {
            console.error("Error creating VisionBoard:", error);
            return c.json(
                {
                    error: "Failed to create VisionBoard",
                    details: error instanceof Error ? error.message : error,
                },
                500,
            );
        }
    })
    /**
     * Overview: Post a new VisionBoard using preset
     * POST /api/visionboard/preset
     * Body:
     * Response: Newly created VisionBoard with details
     */
    .post("/preset", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        // Extract form data
        const formData = await c.req.formData();
        const imageFiles = formData.getAll("imageFiles") as File[];
        const metaList = JSON.parse(formData.get("meta") as string);
        const screenshotFile = formData.get("screenshotFile") as File;
        const colors = JSON.parse(formData.get("colors") as string);
        const keywords = JSON.parse(formData.get("keywords") as string);
        const title = formData.get("title") as string;
        console.log("imageFiles", imageFiles);
        if (!screenshotFile || !(screenshotFile instanceof File)) {
            return c.json({ error: "Screenshot file is required" }, 400);
        }
        if (
            !imageFiles ||
            imageFiles.length === 0 ||
            !(imageFiles[0] instanceof File)
        ) {
            return c.json(
                { error: "At least one image file is required" },
                400,
            );
        }
        const vbService = new VbService(db);
        try {
            // Upload Images
            const imagePaths = await vbService.uploadImages(
                payload.id,
                imageFiles,
                "webp",
                STYLE_BOARD_IMAGES_DIR,
            );
            // Upload Screenshot
            const screenshotPath = await vbService.uploadImages(
                payload.id,
                [screenshotFile],
                screenshotFile.type,
                STYLE_BOARD_SCREENSHOTS_DIR,
            );

            // Create VisionBoard record in DB
            const newVbDetail = await vbService.createPresetVisionBoard(
                payload.id,
                screenshotPath[0],
                imagePaths,
                metaList,
                title,
                colors,
                keywords,
            );

            // Trigger recommendation generation in the background
            const recService = new RecommendationService(db);
            recService.getRecommendations(newVbDetail.id).catch((err) => {
                console.error(
                    "Failed to generate recommendations for new VB:",
                    err,
                );
            });

            return c.json(newVbDetail);
        } catch (error) {
            console.error("Error creating VisionBoard:", error);
            return c.json(
                {
                    error: "Failed to create VisionBoard",
                    details: error instanceof Error ? error.message : error,
                },
                500,
            );
        }
    })
    /**
     * Overview: Patch a VisionBoard
     * Patch /api/visionboard/:id
     * :id - VisionBoard ID to update
     * Body:
     * Response:
     */
    .patch("/:id", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }
        const vbId = c.req.param("id");
        const updateVbData: any = {};

        // Extract Form Data
        const formData = await c.req.formData();
        const title = formData.get("title") as string | undefined;
        if (title !== null) {
            updateVbData.title = title;
        }

        const screenshotFile = formData.get("screenshotFile") as File;
        if (screenshotFile && screenshotFile instanceof File) {
            updateVbData.screenshotFile = screenshotFile;
        }

        const colorsStr = formData.get("colors") as string | null;
        const colors = colorsStr ? JSON.parse(colorsStr) : undefined;
        if (colors) {
            updateVbData.colors = colors;
        }

        const imagesStr = formData.get("images") as string | null;
        const images = imagesStr ? JSON.parse(imagesStr) : undefined;
        if (imagesStr) {
            updateVbData.images = images;
        }

        const imageFiles = formData.getAll("imageFiles") as File[];
        if (
            imageFiles &&
            imageFiles.length > 0 &&
            imageFiles[0] instanceof File
        ) {
            updateVbData.imageFiles = imageFiles;
        }

        const keywordsStr = formData.get("keywords") as string | null;
        const keywords = keywordsStr ? JSON.parse(keywordsStr) : undefined;
        if (keywords) {
            updateVbData.keywords = keywords;
        }

        const selectedRoomTypeIdsStr = formData.get("selectedRoomTypeIds") as
            | string
            | null;
        if (selectedRoomTypeIdsStr) {
            updateVbData.selectedRoomTypeIds = JSON.parse(
                selectedRoomTypeIdsStr,
            );
        }

        const vbService = new VbService(db);
        try {
            const [screenshotPath] = await vbService.uploadImages(
                payload.id,
                screenshotFile ? [screenshotFile] : [],
                "png",
                STYLE_BOARD_SCREENSHOTS_DIR,
            );
            updateVbData.screenshotPath = screenshotPath;

            const imagePaths = await vbService.uploadImages(
                payload.id,
                imageFiles,
                "png",
                STYLE_BOARD_IMAGES_DIR,
            );

            updateVbData.imagePaths = imagePaths;

            const updatedVbId = await vbService.updateVisionBoard(
                payload.id,
                vbId,
                updateVbData,
            );

            const updatedVb = await vbService.getVisionBoard(payload.id, updatedVbId);

            // Generate description (if screenshot changed) then recommendations in the background
            const recService = new RecommendationService(db);
            (async () => {
                try {
                    if (screenshotPath) {
                        const signedUrl =
                            await vbService.getSignedUrl(screenshotPath);
                        if (signedUrl) {
                            const descResult = await vbService.analyzeVb(
                                signedUrl,
                                "description",
                            );
                            if (descResult.description) {
                                await vbService.updateVisionBoard(
                                    payload.id,
                                    vbId,
                                    {
                                        description: descResult.description,
                                    },
                                );
                                console.log(
                                    "[Background] Description updated for VB:",
                                    vbId,
                                    "—",
                                    descResult.description,
                                );
                            }
                        }
                    }
                    await recService.getRecommendations(vbId);
                } catch (err) {
                    console.error(
                        "Failed background generation for updated VB:",
                        err,
                    );
                }
            })();

            return c.json(updatedVb);
        } catch (error) {
            console.error("Error updating VisionBoard:", error);
            return c.json(
                {
                    error: "Failed to update VisionBoard",
                    details: error instanceof Error ? error.message : error,
                },
                500,
            );
        }
    })
    /**
     * Overview: Analyze the image to extract colors, keywords, title,font
     * Post /api/visionboard/:id/analysis/:type
     * :id - VisionBoard ID to analyze
     * :type - Type of analysis to perform ( "colors", "keywords", "title", "all")
     * Body: None
     * Response: Analysis result based on the type (e.g., list of colors, keywords, title, font)
     */
    .post("/:id/analysis/:type", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        const vbId = c.req.param("id");
        if (!vbId) {
            return c.json({ error: "VisionBoard ID is required" }, 400);
        }

        const typeParam = c.req.param("type");
        if (!VBAnalysisTypeList.includes(typeParam as AnalysisType)) {
            return c.json({ error: "Invalid analysis type" }, 400);
        }
        const type: AnalysisType = typeParam as AnalysisType;

        const formData = await c.req.formData();
        const screenshotFile = formData.get("screenshotFile") as File;
        if (!screenshotFile || !(screenshotFile instanceof File)) {
            return c.json({ error: "Screenshot file is required" }, 400);
        }

        const vbService = new VbService(db);
        try {
            const screenshotPath = await vbService.uploadImages(
                payload.id,
                [screenshotFile],
                "png",
                STYLE_BOARD_SCREENSHOTS_DIR,
            );
            await vbService.updateVisionBoard(payload.id, vbId, {
                screenshotPath: screenshotPath[0],
            });
            const signedUrl = await vbService.getSignedUrl(screenshotPath[0]);
            if (!signedUrl) {
                throw new Error("Failed to get signed URL for screenshot");
            }
            const analysisResult = await vbService.analyzeVb(
                signedUrl,
                type,
                vbId,
                payload.id,
            );
            if (analysisResult.description) {
                await vbService.updateVisionBoard(payload.id, vbId, {
                    description: analysisResult.description,
                });
            }
            return c.json(analysisResult);
        } catch (error) {
            if (error instanceof VisionBoardError) {
                console.error("Error analyzing VisionBoard:", error.message);
            }
            return c.json(
                { error: "Failed to analyze VisionBoard", details: error },
                500,
            );
        }
    })
    /**
     * Overview: Delete a VisionBoard
     * Delete /api/visionboard/:id
     * :id - VisionBoard ID to analyze
     * Body: None
     * Response:
     */
    .delete("/:id", async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        const vbId = c.req.param("id");
        if (!vbId) {
            return c.json({ error: "VisionBoard ID is required" }, 400);
        }
        const vbService = new VbService(db);
        try {
            await vbService.deleteVisionBoard(payload.id, vbId);
            console.log("VisionBoard deleted successfully");
            return c.json({ message: "VisionBoard deleted successfully" });
        } catch (error) {
            console.error("Error deleting VisionBoard:", error);
            return c.json(
                { error: "Failed to delete VisionBoard", details: error },
                500,
            );
        }
    });
export default vbRoutes;
