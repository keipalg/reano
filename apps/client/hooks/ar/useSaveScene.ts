import { useState, useCallback } from "react";
import { useAuthStore } from "@/store/authStore";
import { useARFurnitureStore } from "@/store/arStore";
import { useToastStore } from "@/store/toastStore";
import {
    savePlacedFurniture,
    uploadSceneThumbnail,
    type SceneItem,
} from "@/utils/galleryApi";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";
import createClient from "@/utils/honoClient";

export type SaveSceneOptions = {
    captureThumbnail?: boolean;
};

export type SaveSceneResult = {
    success: boolean;
    sceneId?: string;
};

export function useSaveScene(
    navigatorRef: React.RefObject<any>,
    scene: SceneItem | null,
    vbId: string | undefined,
    roomType: string | undefined,
) {
    const [isSaving, setIsSaving] = useState(false);
    const token = useAuthStore((state) => state.token);
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const showToast = useToastStore((state) => state.show);

    const createSceneIfNotExists = useCallback(
        async (
            currentSceneId: string | undefined | null,
            options?: { thumbnailPath?: string; captureThumbnail?: boolean },
        ): Promise<string | undefined> => {
            if (currentSceneId) return currentSceneId;
            if (!token) return undefined;

            let sceneTitle = "Untitled Scene";
            let roomTypeId: string | undefined = roomType;
            const selectedVbId = vbId || scene?.vbId;

            if (selectedVbId) {
                try {
                    const vbDetail = await fetchVisionBoardDetail(
                        token,
                        selectedVbId,
                    );
                    const roomTypeName = vbDetail.roomTypes[0]?.name;
                    sceneTitle = roomTypeName
                        ? `${vbDetail.title} - ${roomTypeName}`
                        : vbDetail.title;
                    if (!roomTypeId) {
                        roomTypeId = vbDetail.roomTypes[0]?.id;
                    }
                } catch (e) {
                    console.error("Failed to fetch VB details:", e);
                }
            }

            let thumbnailPath = options?.thumbnailPath;
            if (options?.captureThumbnail && navigatorRef.current) {
                try {
                    const timestamp = new Date().getTime();
                    const filename = `scene_thumb_${timestamp}`;
                    const result = await navigatorRef.current._takeScreenshot(
                        filename,
                        false,
                    );

                    if (result?.success && result?.url) {
                        const uploadResult = await uploadSceneThumbnail(
                            token,
                            result.url,
                        );
                        thumbnailPath = uploadResult.path;
                    }
                } catch (e) {
                    console.error("Failed to capture thumbnail:", e);
                }
            }

            try {
                const client = createClient(token);
                const sceneRes = await client.api.ar.scene.$post({
                    json: {
                        title: sceneTitle,
                        roomType: roomTypeId,
                        thumbnailPath,
                        vbId: selectedVbId || undefined,
                    },
                });

                if (!sceneRes.ok) {
                    console.error("Failed to create scene");
                    console.error(await sceneRes.text());
                    return undefined;
                }

                const { id } = await sceneRes.json();
                return id;
            } catch (error) {
                console.error("Error creating scene:", error);
                return undefined;
            }
        },
        [token, vbId, scene?.vbId, roomType, navigatorRef],
    );

    const saveScene = useCallback(
        async (options: SaveSceneOptions = {}): Promise<SaveSceneResult> => {
            const { captureThumbnail = false } = options;

            if (placedItems.length === 0) {
                showToast("No furniture to save", "warning");
                return { success: false };
            }

            if (!token) {
                showToast("Not authenticated", "warning");
                return { success: false };
            }

            setIsSaving(true);

            try {
                let currentSceneId = scene?.id;

                // Create scene if it doesn't exist (with thumbnail capture if needed)
                currentSceneId = await createSceneIfNotExists(currentSceneId, {
                    captureThumbnail,
                });

                if (!currentSceneId) {
                    showToast("Failed to create scene", "warning");
                    return { success: false };
                }

                // Save placed furniture
                const furnitureToSave = placedItems.map((item) => ({
                    skuId: item.skuId,
                    positionX: item.position[0],
                    positionY: item.position[1],
                    positionZ: item.position[2],
                    rotationX: item.rotation[0],
                    rotationY: item.rotation[1],
                    rotationZ: item.rotation[2],
                    scale: item.scale,
                }));

                await savePlacedFurniture(
                    token,
                    currentSceneId,
                    furnitureToSave,
                );

                showToast("Scene saved successfully", "success");
                console.log("Scene saved successfully");

                return { success: true, sceneId: currentSceneId };
            } catch (error) {
                console.error("Error saving scene:", error);
                showToast("Failed to save scene", "warning");
                return { success: false };
            } finally {
                setIsSaving(false);
            }
        },
        [placedItems, token, scene?.id, createSceneIfNotExists, showToast],
    );

    return {
        saveScene,
        createSceneIfNotExists,
        isSaving,
        hasFurniture: placedItems.length > 0,
    };
}
