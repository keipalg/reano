import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import authRoutes from "./features/auth/authRoutes.js";
import { jwt } from "hono/jwt";
import sampleRoutes from "./features/sample/sampleRoutes.js";

const app = new Hono();
app.route("/api/auth", authRoutes);

app.use(
    "/api/*",
    jwt({
        secret: process.env.JWT_SECRET!,
        alg: "HS256",
    }),
);

app.route("/api", sampleRoutes);

serve(
    {
        fetch: app.fetch,
        port: 3000,
    },
    (info) => {
        console.log(`Server is running on http://localhost:${info.port}`);
    },
);
