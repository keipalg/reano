import { serve } from "@hono/node-server";
import "dotenv/config";
import { Hono } from "hono";
import { jwt } from "hono/jwt";
import authRoutes from "./features/auth/authRoutes.js";
import recolouringRoute from "./features/recolouring/recolouringRoute.js";
import sampleRoutes from "./features/sample/sampleRoutes.js";
import vbRoutes from "./features/visionboard/vbRoutes.js";
import furnitureListRoutes from "./features/furnitureList/furnitureListRoutes.js";

const app = new Hono();
app.route("/api/auth", authRoutes);

app.use(
    "/api/*",
    jwt({
        secret: process.env.JWT_SECRET!,
        alg: "HS256",
    }),
);

app.route("/api/recolouring", recolouringRoute);
app.route("/api", sampleRoutes);
app.route("/api/furniture", furnitureListRoutes);
app.route("/api/visionboard", vbRoutes);

serve(
    {
        fetch: app.fetch,
        port: 3000,
    },
    (info) => {
        console.log(`Server is running on http://localhost:${info.port}`);
    },
);
