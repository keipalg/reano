import 'dotenv/config';
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { db } from './db/dbClient.js'

const app = new Hono()

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.get('/data', async(c) => {
  const result = await db.transaction(async(tx) => {
    return await tx.query.sampleTable.findFirst();
  })
  return c.json(result);
})

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})
