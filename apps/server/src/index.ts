import { serve } from "@hono/node-server";
import "dotenv/config";
import { app } from "./routes.js";

serve(
    {
        fetch: app.fetch,
        port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
    },
    (info) => {
        console.log(`Server is running on http://localhost:${info.port}`);
    },
);
