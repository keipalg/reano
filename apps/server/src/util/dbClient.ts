import "dotenv/config";

import { createDb } from "@reano/db";

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not defined in environment variables");
}

export const db = createDb(process.env.DATABASE_URL);
