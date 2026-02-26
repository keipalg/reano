import { Hono } from "hono";
import { db } from "../../util/dbClient.js";
import { RoomTypeService } from "./roomTypeService.js";

const roomTypeRoute = new Hono().get("/", async (c) => {
    const roomTypeService = new RoomTypeService(db);
    try {
        const roomTypes = await roomTypeService.getRoomTypes();
        return c.json({ roomTypes });
    } catch (error) {
        console.error("Error retrieving room types:", error);
        return c.json({ error: "Failed to retrieve room types" }, 500);
    }
});

export default roomTypeRoute;
