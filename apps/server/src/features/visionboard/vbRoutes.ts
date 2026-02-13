import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import { VbService } from "./vbService.js";
import { VisionBoardError } from "./vbError.js";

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

export default vbRoutes;
