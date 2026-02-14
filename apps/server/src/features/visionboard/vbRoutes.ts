import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import { VbService } from "./vbService.js";
import { VisionBoardError } from "./vbError.js";
import {
    ValidationNewVb,
    ValidationUpdatedVb,
    vbValidator,
    type NewVbInput,
    type UpdatedVbInput,
} from "./vbValidation.js";

const vbRoutes = new Hono();

/**
 * Overview: Get a VisionBoard List
 * GET /api/visionboard
 * Body: None
 * Response: { visionBoardList }
 */
vbRoutes.get("/", async (c) => {
    const payload = c.get("jwtPayload");
    if (!payload || !payload.sub) {
        return c.json({ error: "Unauthorized: Missing or invalid token" }, 401);
    }

    const vbService = new VbService(db);
    try {
        const vbList = await vbService.getVBList(payload.id);
        return c.json({ visionBoards: vbList });
    } catch (error) {
        if (error instanceof VisionBoardError) {
            console.error("Error retrieving VisionBoard list:", error.message);
        }
        return c.json({ error: "Failed to retrieve VisionBoard list" }, 500);
    }
});

/**
 * Overview: Get a VisionBoard Detail
 * GET /api/visionboard/:id
 * Body: None
 * Response: { visionBoard: { id, title, font, createdAt, updatedAt, colors: VbColor[], images: VbImage[], keywords: VbKeyword[] } }
 */
vbRoutes.get("/:id", async (c) => {
    const payload = c.get("jwtPayload");
    if (!payload || !payload.sub) {
        return c.json({ error: "Unauthorized: Missing or invalid token" }, 401);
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
        return c.json({ error: "Failed to retrieve VisionBoard detail" }, 500);
    }
});

/**
 * Overview: Post a new VisionBoard
 * POST /api/visionboard
 * Body: ValidationNewVb
 * Response: Newly created VisionBoard with details
 */
vbRoutes.post("/", vbValidator(ValidationNewVb), async (c) => {
    const payload = c.get("jwtPayload");
    if (!payload || !payload.sub) {
        return c.json({ error: "Unauthorized: Missing or invalid token" }, 401);
    }

    const newVbData: NewVbInput = c.req.valid("json");

    const vbService = new VbService(db);
    try {
        const newVb = await vbService.createVisionBoard(payload.id, newVbData);
        return c.json({ visionBoard: newVb });
    } catch (error) {
        if (error instanceof VisionBoardError) {
            console.error("Error creating VisionBoard:", error.message);
        }
        return c.json(
            { error: "Failed to create VisionBoard", details: error },
            500,
        );
    }
});

/**
 * Overview: Patch a VisionBoard
 * Patch /api/visionboard
 * Body:
 * Response:
 */
vbRoutes.patch("/:id", vbValidator(ValidationUpdatedVb), async (c) => {
    const payload = c.get("jwtPayload");
    if (!payload || !payload.sub) {
        return c.json({ error: "Unauthorized: Missing or invalid token" }, 401);
    }

    const vbId = c.req.param("id");
    const updateVbData: UpdatedVbInput = c.req.valid("json");

    const vbService = new VbService(db);
    try {
        const updatedVb = await vbService.updateVisionBoard(
            payload.id,
            vbId,
            updateVbData,
        );
        return c.json({ visionBoard: updatedVb });
    } catch (error) {
        if (error instanceof VisionBoardError) {
            console.error("Error updating VisionBoard:", error.message);
        }
        return c.json(
            { error: "Failed to update VisionBoard", details: error },
            500,
        );
    }
});

export default vbRoutes;
