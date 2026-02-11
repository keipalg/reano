import "dotenv/config";

import { createDb, type NeonDbTx } from "@reano/db";

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not defined in environment variables");
}

export const db: NeonDbTx = createDb(process.env.DATABASE_URL);
