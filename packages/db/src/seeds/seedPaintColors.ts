import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { paintColorTable } from "../db/schema.js";
// Color data sourced from the official Sherwin-Williams color catalog:
// https://images.sherwin-williams.com/content_images/sw-pdf-sherwin-williams-colorc.pdf
import swColors from "./sw-colors.json" with { type: "json" };

// Use the HTTP driver for the seed script — avoids WebSocket keep-alive issues
// that cause the neon-serverless driver to hang in a one-off script context.
const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

async function seed() {
    console.log("Clearing existing paint colors...");
    await db.delete(paintColorTable);

    console.log(`Seeding ${swColors.length} Sherwin-Williams colors...`);

    const BATCH_SIZE = 500;
    for (let i = 0; i < swColors.length; i += BATCH_SIZE) {
        const batch = swColors.slice(i, i + BATCH_SIZE);
        await db
            .insert(paintColorTable)
            .values(
                batch.map((c) => ({
                    brand: "Sherwin-Williams",
                    name: c.name,
                    code: c.code,
                    hex: c.hex,
                    r: c.r,
                    g: c.g,
                    b: c.b,
                })),
            )
            .onConflictDoNothing();
        console.log(
            `  Inserted batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(swColors.length / BATCH_SIZE)}`,
        );
    }

    console.log("Seed complete.");
    process.exit(0);
}

seed().catch((e) => {
    console.error(e);
    process.exit(1);
});
