import { serve } from "@hono/node-server";
import "dotenv/config";
import { app } from "./routes.js";
import { getPaintColorCache } from "./features/recolouring/paintColorService.js";

serve(
    {
        fetch: app.fetch,
        port: process.env.PORT ? parseInt(process.env.PORT) : 3000,
    },
    (info) => {
        console.log(`Server is running on http://localhost:${info.port}`);
        // Warm paint color cache on startup to avoid cold query on first match.
        getPaintColorCache().catch((e) =>
            console.warn("[Startup] Paint color cache warm failed:", e),
        );
    },
);
