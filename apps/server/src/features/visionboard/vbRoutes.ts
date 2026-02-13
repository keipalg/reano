import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import * as v from "valibot";
import { VbService } from "./vbService.js";
import { VisionBoardError } from "./vbError.js";
import { sValidator } from "@hono/standard-validator";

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
 * Body:
 * Response: { visionBoardId }
 */
const vbSchema = v.object({
    userId: v.string(),
    password: v.string(),
    name: v.string(),
    email: v.string(),
    priceRangePreference: v.optional(v.string()),
});
vbRoutes.post("/", sValidator("json", vbSchema), async (c) => {
    const payload = c.get("jwtPayload");
    if (!payload || !payload.sub) {
        return c.json({ error: "Unauthorized: Missing or invalid token" }, 401);
    }
});
export default vbRoutes;
