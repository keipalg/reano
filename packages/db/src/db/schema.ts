import { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, real, integer } from "drizzle-orm/pg-core";

export const sampleTable = pgTable("sample", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
});

export type Sample = InferSelectModel<typeof sampleTable>;
export type NewSample = InferInsertModel<typeof sampleTable>;

// =========================================
// User related tables
// =========================================
export const userTable = pgTable("user", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull().unique(),
    password: text("password").notNull(),
});

export type User = InferSelectModel<typeof userTable>;
export type NewUser = InferInsertModel<typeof userTable>;

// =========================================
// AR related tables
// =========================================


// =========================================
// Furniture Recommendation related tables
// =========================================


// =========================================
// Vision Board related tables
// =========================================


// =========================================
// Image Recolouring related tables
// =========================================
export const recolouredImageTable = pgTable("recoloured_image", {
    // TODO: After scene table is created, add references
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .notNull()
        .references(() => userTable.id, { onDelete: "cascade" }),
    // sceneId can be null, able to not belong to a scene
    sceneId: uuid("scene_id"), // TODO: .references(() => sceneTable.id)
    path: text("path").notNull(),
    area: text("area"), // "wall" | "floor" 
    hexCode: text("hex_code"),
    rgbValue: text("rgb_value"),
    pantoneCode: text("pantone_code"),
    pantoneName: text("pantone_name"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type RecolouredImage = InferSelectModel<typeof recolouredImageTable>;
export type NewRecolouredImage = InferInsertModel<typeof recolouredImageTable>;

// =========================================
// Shopping List related tables
// =========================================
export const shoppingListItemTable = pgTable("shopping_list_item", {
    // TODO: After sku and scene table is created, add references
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .notNull()
        .references(() => userTable.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    quantity: integer("quantity").notNull().default(1),
    skuId: uuid("sku_id").notNull(), // TODO: .references(() => skuTable.id)
    sceneId: uuid("scene_id").notNull(), // TODO: .references(() => sceneTable.id)
    addedAt: timestamp("added_at").defaultNow().notNull(),
    purchasedAt: timestamp("purchased_at"),
    fbPrice: real("fb_price"),
});

export type ShoppingListItem = InferSelectModel<typeof shoppingListItemTable>;
export type NewShoppingListItem = InferInsertModel<typeof shoppingListItemTable>;

// =========================================
// Other tables, views etc.
// =========================================