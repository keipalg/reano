import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { relations, sql } from "drizzle-orm";
import {
    pgTable,
    text,
    uuid,
    timestamp,
    real,
    integer,
    decimal,
    primaryKey,
    boolean,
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
    image: text("image"),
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

export const refreshTokenTable = pgTable("refresh_token", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .notNull()
        .references(() => userTable.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    revokedAt: timestamp("revoked_at"),
});

export type RefreshToken = InferSelectModel<typeof refreshTokenTable>;
export type NewRefreshToken = InferInsertModel<typeof refreshTokenTable>;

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
    sceneId: uuid("scene_id").references(() => arSceneTable.id, {
        onDelete: "cascade",
    }),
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
    sceneId: uuid("scene_id").references(() => arSceneTable.id, {
        onDelete: "cascade",
    }),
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
export const furnitureCategoryTable = pgTable("furniture_category", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name"),
    midPriceRangeLow: decimal("mid_price_range_low").notNull(),
    midPriceRangeHigh: decimal("mid_price_range_high").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type furnitureCategory = InferSelectModel<typeof furnitureCategoryTable>;
export type newFurnituireCategory = InferInsertModel<
    typeof furnitureCategoryTable
>;

export const furnitureTable = pgTable("furniture", {
    id: uuid("id").primaryKey().defaultRandom(),
    furnitureCtegoryId: uuid("furniture_category_id").references(
        () => furnitureCategoryTable.id,
    ),
    brandId: uuid("brand_id").references(() => brandTable.id),
    name: text("name").notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type furniture = InferSelectModel<typeof furnitureTable>;
export type newFurnituire = InferInsertModel<typeof furnitureTable>;

export const skuTable = pgTable("sku", {
    id: uuid("id").primaryKey().defaultRandom(),
    furnitureId: uuid("furniture_id").references(() => furnitureTable.id),
    retailerId: uuid("retailer_id").references(() => retailerTable.id),
    name: text("name").notNull(),
    width: decimal("width"),
    height: decimal("height"),
    depth: decimal("depth"),
    color: text("color"),
    retailerPageUrl: text("retailer_page_url"),
    price: decimal("price"),
    styleTags: text("style_tags")
        .array()
        .default(sql`'{}'`),
    embedding: real("embedding").array(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type sku = InferSelectModel<typeof skuTable>;
export type newSku = InferInsertModel<typeof skuTable>;

export const brandTable = pgTable("brand", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    websiteUrl: text("website_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type brand = InferSelectModel<typeof brandTable>;
export type newBrand = InferInsertModel<typeof brandTable>;

export const retailerTable = pgTable("retailer", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    websiteUrl: text("website_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type retailer = InferSelectModel<typeof retailerTable>;
export type newRetailer = InferInsertModel<typeof retailerTable>;

export const recommendationTable = pgTable(
    "recommendation",
    {
        visionBoardId: uuid("vision_board_id")
            .notNull()
            .references(() => vision_board.id, { onDelete: "cascade" }),
        skuId: uuid("sku_id")
            .notNull()
            .references(() => skuTable.id),
        ranking: real("ranking").notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [primaryKey({ columns: [table.visionBoardId, table.skuId] })],
);

export type recommendation = InferSelectModel<typeof recommendationTable>;
export type newRecommendation = InferInsertModel<typeof recommendationTable>;

export const furnitureImageTable = pgTable("furniture_image", {
    id: uuid("id").primaryKey().defaultRandom(),
    skuId: uuid("sku_id")
        .notNull()
        .references(() => skuTable.id),
    path: text("path").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type furnitureImage = InferSelectModel<typeof furnitureImageTable>;
export type newFurnitureImage = InferInsertModel<typeof furnitureImageTable>;

export const object3DTable = pgTable("object_3d", {
    id: uuid("id").primaryKey().defaultRandom(),
    skuId: uuid("sku_id")
        .notNull()
        .references(() => skuTable.id),
    path: text("path").notNull(),
    scale: real("scale").notNull().default(1.0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export type object3D = InferSelectModel<typeof object3DTable>;
export type newObject3D = InferInsertModel<typeof object3DTable>;

// =========================================
// Furniture Recommendation relations
// =========================================
export const roomTypeRelations = relations(roomTypeTable, ({ many }) => ({
    roomFurniture: many(roomFurnitureTable),
}));

export const roomFurnitureRelations = relations(
    roomFurnitureTable,
    ({ one }) => ({
        roomType: one(roomTypeTable, {
            fields: [roomFurnitureTable.roomId],
            references: [roomTypeTable.id],
        }),
        furnitureCategory: one(furnitureCategoryTable, {
            fields: [roomFurnitureTable.furnitureId],
            references: [furnitureCategoryTable.id],
        }),
    }),
);

export const furnitureRelations = relations(
    furnitureTable,
    ({ one, many }) => ({
        category: one(furnitureCategoryTable, {
            fields: [furnitureTable.furnitureCtegoryId],
            references: [furnitureCategoryTable.id],
        }),
        brand: one(brandTable, {
            fields: [furnitureTable.brandId],
            references: [brandTable.id],
        }),
        skus: many(skuTable),
    }),
);

export const skuRelations = relations(skuTable, ({ one, many }) => ({
    furniture: one(furnitureTable, {
        fields: [skuTable.furnitureId],
        references: [furnitureTable.id],
    }),
    retailer: one(retailerTable, {
        fields: [skuTable.retailerId],
        references: [retailerTable.id],
    }),
    images: many(furnitureImageTable),
    object3d: many(object3DTable),
}));

export const brandRelations = relations(brandTable, ({ many }) => ({
    furniture: many(furnitureTable),
}));

export const retailerRelations = relations(retailerTable, ({ many }) => ({
    skus: many(skuTable),
}));

export const furnitureImageRelations = relations(
    furnitureImageTable,
    ({ one }) => ({
        sku: one(skuTable, {
            fields: [furnitureImageTable.skuId],
            references: [skuTable.id],
        }),
    }),
);

export const object3DRelations = relations(object3DTable, ({ one }) => ({
    sku: one(skuTable, {
        fields: [object3DTable.skuId],
        references: [skuTable.id],
    }),
}));

// =========================================
// Vision Board related tables
// =========================================
export const vision_board = pgTable("vision_board", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .references(() => userTable.id)
        .notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    font: text("font").notNull(),
    screenshotPath: text("screenshot_path"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
});
export type VisionBoard = InferSelectModel<typeof vision_board>;
export type NewVisionBoard = InferInsertModel<typeof vision_board>;

export const vb_keyword = pgTable("vb_keyword", {
    id: uuid("id").primaryKey().defaultRandom(),
    vbId: uuid("vision_board_id")
        .references(() => vision_board.id)
        .notNull(),
    keyword: text("keyword").notNull(),
    x: real("x").notNull(),
    y: real("y").notNull(),
    fontSize: real("font_size").notNull(),
    rotation: real("rotation").notNull(),
    zIndex: integer("z_index").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
});
export type VbKeyword = InferSelectModel<typeof vb_keyword>;
export type NewVbKeyword = InferInsertModel<typeof vb_keyword>;

export const vb_color = pgTable("vb_color", {
    id: uuid("id").primaryKey().defaultRandom(),
    vbId: uuid("vision_board_id")
        .references(() => vision_board.id)
        .notNull(),
    dominant: boolean("dominant").notNull().default(false),
    hexCode: text("hex_code").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
});
export type VbColor = InferSelectModel<typeof vb_color>;
export type NewVbColor = InferInsertModel<typeof vb_color>;

export const vb_image = pgTable("vb_image", {
    id: uuid("id").primaryKey().defaultRandom(),
    vbId: uuid("vision_board_id")
        .references(() => vision_board.id)
        .notNull(),
    imgPath: text("img_path").notNull(),
    x: real("x").notNull(),
    y: real("y").notNull(),
    width: real("width").notNull(),
    height: real("height").notNull(),
    rotation: real("rotation").notNull(),
    zIndex: integer("z_index").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
        .notNull()
        .defaultNow()
        .$onUpdate(() => new Date()),
});
export type VbImage = InferSelectModel<typeof vb_image>;
export type NewVbImage = InferInsertModel<typeof vb_image>;

export const vb_room_type = pgTable(
    "vb_room_type",
    {
        vbId: uuid("vision_board_id")
            .references(() => vision_board.id)
            .notNull(),
        roomTypeId: uuid("room_type_id")
            .references(() => roomTypeTable.id)
            .notNull(),
    },
    (table) => [primaryKey({ columns: [table.vbId, table.roomTypeId] })],
);
export type VbRoomType = InferSelectModel<typeof vb_room_type>;
export type NewVbRoomType = InferInsertModel<typeof vb_room_type>;

// =========================================
// Image Recolouring related tables
// =========================================
export const recolouredImageTable = pgTable("recoloured_image", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .notNull()
        .references(() => userTable.id, { onDelete: "cascade" }),
    sceneId: uuid("scene_id").references(() => arSceneTable.id, {
        onDelete: "cascade",
    }),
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
// Favorites tables
// =========================================
export const screenshotFavoriteTable = pgTable(
    "screenshot_favorite",
    {
        userId: uuid("user_id")
            .notNull()
            .references(() => userTable.id, { onDelete: "cascade" }),
        screenshotId: uuid("screenshot_id")
            .notNull()
            .references(() => screenshotTable.id, { onDelete: "cascade" }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (t) => [primaryKey({ columns: [t.userId, t.screenshotId] })],
);

export type ScreenshotFavorite = InferSelectModel<
    typeof screenshotFavoriteTable
>;
export type NewScreenshotFavorite = InferInsertModel<
    typeof screenshotFavoriteTable
>;

export const recolouredImageFavoriteTable = pgTable(
    "recoloured_image_favorite",
    {
        userId: uuid("user_id")
            .notNull()
            .references(() => userTable.id, { onDelete: "cascade" }),
        recolouredImageId: uuid("recoloured_image_id")
            .notNull()
            .references(() => recolouredImageTable.id, { onDelete: "cascade" }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (t) => [primaryKey({ columns: [t.userId, t.recolouredImageId] })],
);

export type RecolouredImageFavorite = InferSelectModel<
    typeof recolouredImageFavoriteTable
>;
export type NewRecolouredImageFavorite = InferInsertModel<
    typeof recolouredImageFavoriteTable
>;

// =========================================
// Shopping List related tables
// =========================================
export const shoppingListItemTable = pgTable("shopping_list_item", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .notNull()
        .references(() => userTable.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    quantity: integer("quantity").notNull().default(1),
    skuId: uuid("sku_id")
        .notNull()
        .references(() => skuTable.id),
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

// =========================================
// Paint Color reference table
// =========================================
export const paintColorTable = pgTable("paint_color", {
    id: uuid("id").primaryKey().defaultRandom(),
    brand: text("brand").notNull().default("Sherwin-Williams"),
    name: text("name").notNull(),
    code: text("code").unique(), // e.g. "SW 6255" — nullable, seeded rows omit this
    hex: text("hex").notNull(), // lowercase without #, e.g. "c4a882"
    r: integer("r").notNull(),
    g: integer("g").notNull(),
    b: integer("b").notNull(),
});

export type PaintColor = InferSelectModel<typeof paintColorTable>;
export type NewPaintColor = InferInsertModel<typeof paintColorTable>;
