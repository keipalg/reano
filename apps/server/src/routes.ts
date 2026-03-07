import { Hono } from "hono";
import { cors } from "hono/cors";
import { jwt } from "hono/jwt";
import arRoute from "./features/ar/arRoute.js";
import authRoutes from "./features/auth/authRoutes.js";
import userRoutes from "./features/auth/userRoutes.js";
import furnitureListRoutes from "./features/furnitureList/furnitureListRoutes.js";
import galleryRoute from "./features/gallery/galleryRoutes.js";
import paintColorsRoute from "./features/recolouring/paintColorsRoute.js";
import recolouredImagesRoute from "./features/recolouring/recolouredImagesRoute.js";
import recolouringRoute from "./features/recolouring/recolouringRoute.js";
import roomTypeRoute from "./features/roomType/roomTypeRoute.js";
import sampleRoutes from "./features/sample/sampleRoutes.js";
import vbRoutes from "./features/visionboard/vbRoutes.js";
import wishListRoute from "./features/wishList/wishListRoute.js";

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
    .route("/api/gallery", galleryRoute)
    .route("/api/furniture", furnitureListRoutes)
    .route("/api/paint-colors", paintColorsRoute)
    .route("/api/recoloured-images", recolouredImagesRoute)
    .route("/api/recolouring", recolouringRoute)
    .route("/api/roomType", roomTypeRoute)
    .route("/api/user", userRoutes)
    .route("/api/visionboard", vbRoutes)
    .route("/api/wishlist", wishListRoute);

export type AppType = typeof app;
