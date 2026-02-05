import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import {
    pgTable,
    text,
    uuid,
    timestamp,
    real,
    integer,
} from "drizzle-orm/pg-core";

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
    name: text("name").notNull(),
    email: text("email").notNull(),
    priceRangePreference: text("price_range_preference").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type User = InferSelectModel<typeof userTable>;
export type NewUser = InferInsertModel<typeof userTable>;

export const accountTable = pgTable("account", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => userTable.id),
    provider: text("provider").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type Account = InferSelectModel<typeof accountTable>;
export type NewAccount = InferInsertModel<typeof accountTable>;

// =========================================
// AR related tables
// =========================================

export const arSceneTable = pgTable("ar_scene", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => userTable.id),
    vbId: uuid("vb_id"),
    title: text("title").notNull(),
    roomType: uuid("room_type").references(() => roomTypeTable.id),
    thumbnailPath: text("thumbnail_path"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type ArScene = InferSelectModel<typeof arSceneTable>;
export type NewArScene = InferInsertModel<typeof arSceneTable>;

export const screenshotTable = pgTable("screenshot", {
    id: uuid("id").primaryKey().defaultRandom(),
    sceneId: uuid("scene_id").references(() => arSceneTable.id),
    type: text("type").notNull(),
    path: text("path").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type Screenshot = InferSelectModel<typeof screenshotTable>;
export type NewScreenshot = InferInsertModel<typeof screenshotTable>;

export const roomTypeTable = pgTable("room_type", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type RoomType = InferSelectModel<typeof roomTypeTable>;
export type NewRoomType = InferInsertModel<typeof roomTypeTable>;

export const roomFurnitureTable = pgTable("room_furniture", {
    roomId: uuid("room_id").references(() => roomTypeTable.id),
    furnitureId: uuid("furniture_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export const placedFurnitureTable = pgTable("placed_furniture", {
    id: uuid("id").primaryKey().defaultRandom(),
    skuId: uuid("sku_id"),
    sceneId: uuid("scene_id").references(() => arSceneTable.id),
    positionX: real("position_x").notNull(),
    positionY: real("position_y").notNull(),
    positionZ: real("position_z").notNull(),
    rotationX: real("rotation_x").notNull(),
    rotationY: real("rotation_y").notNull(),
    rotationZ: real("rotation_z").notNull(),
    scale: real("scale").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type PlacedFurniture = InferSelectModel<typeof placedFurnitureTable>;
export type NewPlacedFurniture = InferInsertModel<typeof placedFurnitureTable>;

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
export type NewShoppingListItem = InferInsertModel<
    typeof shoppingListItemTable
>;

// =========================================
// Other tables, views etc.
// =========================================
