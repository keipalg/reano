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

        const formData = await c.req.formData();
        // screenshot
        const screenshot = formData.get("screenshot");
        if (!screenshot || !(screenshot instanceof File)) {
            return c.json({ error: "Invalid screenshot" }, 400);
        }
        const screenshotBuffer = await screenshot.arrayBuffer();
        // images
        const images = formData.get("images");
        // roomTypeIds
        const roomTypeIds = formData.get("roomTypeIds");
        console.log("Received new VisionBoard creation request with data:", {
            images,
            roomTypeIds,
            screenshot,
        });
        const vbService = new VbService(db);
        try {
            const newVbId = await vbService.createVisionBoard(
                payload.id,
                screenshotBuffer,
                images,
                roomTypeIds,
            );

            // Trigger recommendation generation in the background
            const recService = new RecommendationService(db);
            recService.getRecommendations(newVbId).catch((err) => {
                console.error(
                    "Failed to generate recommendations for new VB:",
                    err,
                );
            });

            return c.json({ vbId: newVbId });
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
    .patch("/:id", vbValidator(ValidationUpdatedVb), async (c) => {
        const payload = c.get("jwtPayload");
        if (!payload || !payload.sub) {
            return c.json(
                { error: "Unauthorized: Missing or invalid token" },
                401,
            );
        }

        const vbId = c.req.param("id");
        const updateVbData: UpdatedVbInput = c.req.valid("json");

        const vbService = new VbService(db);
        try {
            const updatedVbId = await vbService.updateVisionBoard(
                payload.id,
                vbId,
                updateVbData,
            );

            // Trigger recommendation generation in the background
            const recService = new RecommendationService(db);
            recService.getRecommendations(vbId).catch((err) => {
                console.error(
                    "Failed to generate recommendations for updated VB:",
                    err,
                );
            });

            return c.json({ vbId: updatedVbId });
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
     * Overview:
     * Post /api/visionboard/:id/screenshot
     * :id - VisionBoard ID to upload screenshot for
     * Body: FormData with "screenshot" field containing the image file
     * Response: { signedUrl } for uploading the screenshot to S3
     */
    .post("/:id/screenshot", async (c) => {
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
        const formData = await c.req.formData();
        const screenshotFile = formData.get("screenshot") as File;
        if (!screenshotFile) {
            return c.json({ error: "Screenshot file is required" }, 400);
        }

        const vbService = new VbService(db);
        try {
            const { signedUrl } = await vbService.uploadVbScreenshot(
                payload.id,
                vbId,
                screenshotFile,
                screenshotFile.name.split(".").pop()!,
            );
            return c.json({ signedUrl });
        } catch (error) {
            if (error instanceof VisionBoardError) {
                console.error(
                    "Error uploading VisionBoard screenshot:",
                    error.message,
                );
            }
            return c.json(
                {
                    error: "Failed to upload VisionBoard screenshot",
                    details: error,
                },
                500,
            );
        }
    })
    /**
     * Overview: Analyze the image to extract colors, keywords, title,font
     * Get /api/visionboard/:id/analysis/:type
     * :id - VisionBoard ID to analyze
     * :type - Type of analysis to perform ( "colors", "keywords", "title", "all")
     * Body: None
     * Response: Analysis result based on the type (e.g., list of colors, keywords, title, font)
     */
    .get("/:id/analysis/:type", async (c) => {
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

        const vbService = new VbService(db);
        try {
            const analysisResult = await vbService.analyzeVb(vbId, type);
            return c.json({ analysis: analysisResult });
        } catch (error) {
            if (error instanceof VisionBoardError) {
                console.error("Error analyzing VisionBoard:", error.message);
            }
            return c.json(
                { error: "Failed to analyze VisionBoard", details: error },
                500,
            );
        }
    });
export default vbRoutes;
