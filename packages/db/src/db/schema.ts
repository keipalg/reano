import { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { pgTable, text, uuid } from "drizzle-orm/pg-core";

export const sampleTable = pgTable("sample", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
});

export type Sample = InferSelectModel<typeof sampleTable>;
export type NewSample = InferInsertModel<typeof sampleTable>;

export const userTable = pgTable("user", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull().unique(),
    password: text("password").notNull(),
});

export type User = InferSelectModel<typeof userTable>;
export type NewUser = InferInsertModel<typeof userTable>;