import { serve } from "@hono/node-server";
import "dotenv/config";
import { Hono } from "hono";
import { jwt } from "hono/jwt";
import authRoutes from "./features/auth/authRoutes.js";
import recolouringRoute from "./features/recolouring/recolouringRoute.js";
import sampleRoutes from "./features/sample/sampleRoutes.js";
import vbRoutes from "./features/visionboard/vbRoutes.js";
import furnitureListRoutes from "./features/furnitureList/furnitureListRoutes.js";
import arRoute from "./features/ar/arRoute.js";
import recolouredImagesRoute from "./features/recolouring/recolouredImagesRoute.js";
import shoppingListRoute from "./features/shoppingList/shoppingListRoute.js";

const app = new Hono();
app.route("/api/auth", authRoutes);

// app.use(
//     "/api/*",
//     jwt({
//         secret: process.env.JWT_SECRET!,
//         alg: "HS256",
//     }),
// );

app.route("/api/ar", arRoute);
app.route("/api/furniture", furnitureListRoutes);
app.route("/api/recoloured-images", recolouredImagesRoute);
app.route("/api/recolouring", recolouringRoute);
app.route("/api/shopping-list", shoppingListRoute);
app.route("/api/visionboard", vbRoutes);
app.route("/api", sampleRoutes);

serve(
    {
        fetch: app.fetch,
        port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
    },
    (info) => {
        console.log(`Server is running on http://localhost:${info.port}`);
    },
);
