import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./db/schema.js";
import { PgTransaction } from "drizzle-orm/pg-core";
import type { NeonQueryResultHKT } from "drizzle-orm/neon-serverless";
import type { ExtractTablesWithRelations } from "drizzle-orm";
import ws from "ws";

export const createDb = (url: string) => {
    return drizzle({ connection: url, ws, schema });
};

type NeonDb = ReturnType<typeof createDb>;
type NeonTransaction = PgTransaction<
    NeonQueryResultHKT,
    typeof schema,
    ExtractTablesWithRelations<typeof schema>
>;
export type NeonDbTx = NeonDb | NeonTransaction;
export * from "./db/schema.js";
export { eq, and, gte, lte, gt, lt, asc, isNull, isNotNull, type SQL } from "drizzle-orm";
