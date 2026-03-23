import createClient from "./honoClient";
import { downloadAndCacheModel } from "./modelCache";

const PRELOAD_MODEL_IDS =
    process.env.EXPO_PUBLIC_PRELOAD_MODEL_IDS?.split(",").filter(Boolean) ?? [];

/**
 * Preload 3D models for new users after signup.
 * Downloads and caches models in the background.
 * @param token - The user's auth token
 */
export async function preloadModels(token: string): Promise<void> {
    if (PRELOAD_MODEL_IDS.length === 0 || !token) {
        return;
    }

    for (const modelId of PRELOAD_MODEL_IDS) {
        const trimmedId = modelId.trim();
        if (!trimmedId) continue;

        try {
            const client = createClient(token);
            const response = await client.api.ar.model[":modelId"].$get({
                param: { modelId: trimmedId },
            });

            if (!response.ok) {
                console.error(
                    `[PreloadModels] Failed to fetch model ${trimmedId}: ${response.status}`,
                );
                continue;
            }

            const { url, path } = (await response.json()) as {
                url?: string;
                path?: string;
            };

            if (!url) {
                console.error(
                    `[PreloadModels] No signed URL for model ${trimmedId}`,
                );
                continue;
            }

            const downloaded = await downloadAndCacheModel(
                trimmedId,
                path || "",
                url,
            );

            if (!downloaded) {
                console.error(
                    `[PreloadModels] Failed to download model ${trimmedId}`,
                );
            }
        } catch (error) {
            console.error(
                `[PreloadModels] Error preloading model ${trimmedId}:`,
                error,
            );
        }
    }
}
