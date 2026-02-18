import { Hono } from "hono";
import { cors } from "hono/cors";
import { jwt } from "hono/jwt";
import sampleRoutes from "./features/sample/sampleRoutes.js";
import authRoutes from "./features/auth/authRoutes.js";
import arRoute from "./features/ar/arRoute.js";
import recolouringRoute from "./features/recolouring/recolouringRoute.js";
import furnitureListRoutes from "./features/furnitureList/furnitureListRoutes.js";
import vbRoutes from "./features/visionboard/vbRoutes.js";
import recolouredImagesRoute from "./features/recolouring/recolouredImagesRoute.js";
import shoppingListRoute from "./features/shoppingList/shoppingListRoute.js";

export const app = new Hono()
    .use(cors())
    .route("/api", sampleRoutes)
    .route("/api/auth", authRoutes)
    .use(
        "/api/*",
        jwt({
            secret: process.env.JWT_SECRET!,
            alg: "HS256",
        }),
    )
    .route("/api/ar", arRoute)
    .route("/api/furniture", furnitureListRoutes)
    .route("/api/recoloured-images", recolouredImagesRoute)
    .route("/api/recolouring", recolouringRoute)
    .route("/api/shopping-list", shoppingListRoute)
    .route("/api/visionboard", vbRoutes);

export type AppType = typeof app;
