import { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { pgTable, text, uuid } from "drizzle-orm/pg-core";

export const sampleTable = pgTable("sample", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
});

export type Sample = InferSelectModel<typeof sampleTable>;
export type NewSample = InferInsertModel<typeof sampleTable>;