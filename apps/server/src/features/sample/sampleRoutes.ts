import { Hono } from "hono";
import { SampleService } from "./sampleService.js";
import { db } from "../../util/dbClient.js";

const sampleRoutes = new Hono()
    .get("/", (c) => {
        return c.text("Hello Hono!");
    })
    .get("/data", async (c) => {
        const sampleService = new SampleService(db);
        const result = await sampleService.getSampleData();
        return c.json(result);
    });

export default sampleRoutes;
