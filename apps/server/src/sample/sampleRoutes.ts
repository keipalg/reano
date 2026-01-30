import { Hono } from "hono"
import { db } from "../util/dbClient.js"
import { SampleService } from "./sampleService.js"

const sampleRoutes = new Hono()

sampleRoutes.get('/', (c) => {
  return c.text('Hello Hono!')
})

sampleRoutes.get('/data', async(c) => {
  const sampleService = new SampleService(db);
  const result = await sampleService.getSampleData();
  return c.json(result);
})

export default sampleRoutes;