import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { TouchableOpacity, Image, Dimensions } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as Device from "expo-device";
import { useIsFocused } from "@react-navigation/native";

import FurnitureListBottomSheet from "@/components/furnitureList/furnitureListBottomSheet";
import { Text } from "@/components/ui/text";
import { Box } from "@/components/ui/box";
import { useRef, useState, useEffect, useCallback } from "react";
import ARView from "@/components/ar/arView";
import createClient from "@/utils/honoClient";
import { useAuthStore } from "@/store/authStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";
import {
    fetchSceneById,
    uploadVideo,
    fetchPlacedFurnitureBySceneId,
    uploadSceneThumbnail,
    type SceneItem,
    type PlacedFurnitureItem,
} from "@/utils/galleryApi";
import * as Haptics from "expo-haptics";
import BackButton from "@/components/common/button/BackButton";
import { useARFurnitureStore } from "@/store/arStore";
import { useFurnitureStore } from "@/store/furnitureStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import { ArScreenshotBottomSheet } from "@/components/ar/bottomsheet/ArScreenshotBottomSheet";
import { ArObjectSelectedBottomSheet } from "@/components/ar/bottomsheet/ArObjectSelectedBottomSheet";
import { FurnitureModel } from "@/components/ar/atTypes";
import { getArModelTypes } from "@/components/ar/arModelTypes";
import BottomSheet from "@gorhom/bottom-sheet";
import type { FurnitureItem } from "@/components/furnitureList/types";
import { useFurnitureList } from "@/hooks/furniture/useFurnitureList";
import { ArGestureGuide } from "@/components/ar/ArGestureGuide";
import { useOnboardingStore } from "@/store/onboardingStore";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import { getPlatformFilePath } from "@/utils/filePath";
import { ArToolBar } from "@/components/ar/ArToolBar";
import { useSaveScene } from "@/hooks/ar/useSaveScene";

export default function ARScreen() {
    const { vbId, sceneId, roomType } = useLocalSearchParams<{
        vbId?: string;
        sceneId?: string;
        roomType?: string;
    }>();
    const navigatorRef = useRef<any>(null);
    const arEnabled = process.env.EXPO_PUBLIC_ENABLE_AR === "true";
    const token = useAuthStore((state) => state.token);
    const userId = useAuthStore((state) => state.user?.id);
    const [isRecording, setIsRecording] = useState(false);
    const [scene, setScene] = useState<SceneItem | null>(null);
    const isFocused = useIsFocused();
    const hasSeenARGestureGuide = useOnboardingStore(
        (state) => state.hasSeenARGestureGuide,
    );
    const markARGestureGuideSeen = useOnboardingStore(
        (state) => state.markARGestureGuideSeen,
    );
    const clearAll = useARFurnitureStore((state) => state.clearAll);
    const setSelectedFurnitureItem = useFurnitureStore(
        (state) => state.setSelectedItem,
    );
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const addFurniture = useARFurnitureStore((state) => state.addFurniture);
    const replaceFurniture = useARFurnitureStore(
        (state) => state.replaceFurniture,
    );
    const isFurnitureSheetOpen = useARFurnitureStore(
        (state) => state.isFurnitureSheetOpen,
    );
    const hasInitialized = useRef(false);
    const router = useRouter();

    // Use the unified save scene hook
    const { saveScene, isSaving, hasFurniture } = useSaveScene(
        navigatorRef,
        scene,
        vbId,
        roomType,
    );

    // Helper function to create scene if it doesn't exist (for screenshots/videos)
    const createSceneIfNotExists = async (
        currentSceneId: string | undefined | null,
        options?: { thumbnailPath?: string; captureThumbnail?: boolean },
    ): Promise<string | undefined> => {
        if (currentSceneId) return currentSceneId;
        if (!token) return undefined;

        let sceneTitle = "Untitled Scene";
        // Use roomType from URL params if provided
        let roomTypeId: string | undefined = roomType;
        const selectedVbId = vbId || scene?.vbId;

        // Only fetch VB details if we need the title or don't have roomType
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
                // Only use VB roomType if URL param wasn't provided
                if (!roomTypeId) {
                    roomTypeId = vbDetail.roomTypes[0]?.id;
                }
            } catch (e) {
                console.error("Failed to fetch VB details:", e);
            }
        }

        // Handle thumbnail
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
    };

    // Object selected bottom sheet state
    const objectSelectedSheetRef = useRef<BottomSheet>(null);
    const [selectedARItem, setSelectedARItem] = useState<FurnitureItem | null>(
        null,
    );
    const { items: furnitureItems } = useFurnitureList();
    const furnitureItemsRef = useRef(furnitureItems);
    useEffect(() => {
        furnitureItemsRef.current = furnitureItems;
    }, [furnitureItems]);

    function handleARVariantSelect(variant: FurnitureItem) {
        // Swap the 3D model in AR if the current item is placed, preserving position/rotation
        if (selectedARItem && variant.object_3d?.path) {
            const isPlaced = placedItems.some(
                (p) => p.skuId === selectedARItem.sku.id,
            );
            if (isPlaced) {
                const newModel: FurnitureModel = {
                    modelId: variant.object_3d.id,
                    modelType: getArModelTypes(variant.object_3d.path),
                    skuId: variant.sku.id,
                    scale: variant.object_3d.scale,
                    path: variant.object_3d.path,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0],
                };
                replaceFurniture(selectedARItem.sku.id, newModel);
            }
        }
        setSelectedARItem(variant);
    }

    // Screenshot preview state
    const previewSheetRef = useRef<BottomSheet>(null);
    const [capturedImageUri, setCapturedImageUri] = useState<string | null>(
        null,
    );
    const [capturedFilename, setCapturedFilename] = useState<string>("");
    const [capturedVideoUri, setCapturedVideoUri] = useState<string | null>(
        null,
    );
    const [isVideoPreview, setIsVideoPreview] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setImageMimeType = useRecolouringStore(
        (state) => state.setImageMimeType,
    );
    const setSceneId = useRecolouringStore((state) => state.setSceneId);
    const [previewSheetHeight, setPreviewSheetHeight] = useState(0);

    useEffect(() => {
        if (isFocused && !hasInitialized.current) {
            hasInitialized.current = true;
            clearAll();
        }
    }, [isFocused, clearAll]);

    // Load placed furniture when sceneId changes and scene is loaded
    useEffect(() => {
        const loadPlacedFurniture = async () => {
            if (!sceneId || !token || !scene || furnitureItems.length === 0)
                return;

            try {
                const furniture = await fetchPlacedFurnitureBySceneId(
                    token,
                    sceneId,
                );
                if (furniture.length > 0) {
                    clearAll();
                    furniture.forEach((item: PlacedFurnitureItem) => {
                        if (item.skuId) {
                            // Look up the full furniture item by skuId
                            const furnitureItem =
                                furnitureItemsRef.current.find(
                                    (f) => f.sku.id === item.skuId,
                                );

                            if (furnitureItem?.object_3d) {
                                const modelItem: FurnitureModel = {
                                    skuId: item.skuId,
                                    modelId: furnitureItem.object_3d.id,
                                    modelType: getArModelTypes(
                                        furnitureItem.object_3d.path,
                                    ),
                                    path: furnitureItem.object_3d.path,
                                    scale: item.scale,
                                    position: [
                                        item.positionX,
                                        item.positionY,
                                        item.positionZ,
                                    ],
                                    rotation: [
                                        item.rotationX,
                                        item.rotationY,
                                        item.rotationZ,
                                    ],
                                };
                                addFurniture(modelItem);
                            }
                        }
                    });
                }
            } catch (e) {
                console.error("Failed to load placed furniture:", e);
            }
        };

        loadPlacedFurniture();
    }, [scene, sceneId, token, furnitureItems, addFurniture, clearAll]);

    useEffect(() => {
        if (vbId) {
            useVisionBoardStore.getState().setSelectedVisionBoardId(vbId);
        }
    }, [vbId]);

    useEffect(() => {
        const loadScene = async () => {
            if (!sceneId || !token) return;
            try {
                const sceneData = await fetchSceneById(token, sceneId);
                if (sceneData) {
                    setScene(sceneData);
                    if (sceneData.vbId) {
                        useVisionBoardStore
                            .getState()
                            .setSelectedVisionBoardId(sceneData.vbId);
                    }
                }
            } catch (e) {
                console.error("Failed to load scene:", e);
            }
        };
        loadScene();
    }, [sceneId, token]);

    const [exitModalVisible, setExitModalVisible] = useState(false);
    const [resetModalVisible, setResetModalVisible] = useState(false);

    const handleBack = () => {
        setExitModalVisible(true);
    };

    const handleExitCancel = () => {
        setExitModalVisible(false);
        router.back();
    };

    const handleExitConfirm = async () => {
        setExitModalVisible(false);

        if (!hasFurniture) {
            // No furniture to save, just exit
            router.back();
            return;
        }

        // Use the unified save scene function
        await saveScene({ captureThumbnail: true });
        router.back();
    };

    const handleSaveScene = async () => {
        await saveScene({ captureThumbnail: true });
    };

    const handleReset = () => {
        if (!hasFurniture) {
            // Nothing to reset
            return;
        }
        setResetModalVisible(true);
    };

    const handleResetConfirm = () => {
        setResetModalVisible(false);
        clearAll();
        setSelectedFurnitureItem(null);
    };

    const handleResetCancel = () => {
        setResetModalVisible(false);
    };

    const handleModelClick = (skuId: string) => {
        const clickedItem = furnitureItemsRef.current.find(
            (item) => item.sku.id === skuId,
        );
        if (clickedItem) {
            setSelectedARItem(clickedItem);
            objectSelectedSheetRef.current?.expand();
        }
    };

    const handleTakeScreenshot = async () => {
        if (!navigatorRef.current) return;

        try {
            const timestamp = new Date().getTime();
            const filename = `screenshot_${timestamp}`;
            const result = await navigatorRef.current._takeScreenshot(
                filename,
                false,
            );

            if (!result?.success || !result?.url) {
                return;
            }

            // Store captured image info and show preview
            setCapturedImageUri(result.url);
            setCapturedFilename(filename);
            previewSheetRef.current?.snapToIndex(0);
        } catch (error) {
            console.error("Error taking screenshot:", error);
        }
    };

    const handleRecolourRoom = async () => {
        if (!capturedImageUri) return;

        // Ensure file:// prefix is present — Viro returns bare paths on Android.
        const srcUri = getPlatformFilePath(capturedImageUri);

        // Convert and copy to a plain cache path so Skia's useImage can load it.
        // Matches the pattern used when picking from the device gallery in recolouring.tsx.
        const imageRef =
            await ImageManipulator.manipulate(srcUri).renderAsync();
        const manipulated = await imageRef.saveAsync({
            compress: 0.8,
            format: SaveFormat.JPEG,
        });
        const dest = `${FileSystem.cacheDirectory}recolour_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: manipulated.uri, to: dest });

        setImageUri(dest);
        setImageMimeType("image/jpeg");
        setSceneId(scene?.id ?? null);

        // Close preview and navigate
        resetPreview();
        router.push("/recolouring/preview");
    };

    const handleClosePreview = () => {
        resetPreview();
    };

    const handleRetakePhoto = () => {
        resetPreview();
    };

    const resetPreview = () => {
        previewSheetRef.current?.close();
        setCapturedImageUri(null);
        setCapturedFilename("");
        setCapturedVideoUri(null);
        setIsVideoPreview(false);
    };

    const handleSaveToGallery = async () => {
        if (isVideoPreview) {
            // Handle video upload
            if (!capturedVideoUri) return;

            setIsUploading(true);

            try {
                // Create scene if it doesn't exist (no thumbnail for video)
                const currentSceneId = await createSceneIfNotExists(scene?.id);

                if (!currentSceneId) {
                    console.error("Failed to create scene for video");
                    setIsUploading(false);
                    return;
                }

                // Update scene state if this is a newly created scene
                if (!scene?.id) {
                    setScene({
                        id: currentSceneId,
                        title: "",
                        vbId: vbId || null,
                        roomType: roomType || null,
                        thumbnailPath: null,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                    });
                }

                try {
                    await uploadVideo(token!, currentSceneId, capturedVideoUri);
                    console.log("Video uploaded successfully");
                } catch (uploadError) {
                    console.error("Failed to upload video:", uploadError);
                }

                resetPreview();
            } catch (error) {
                console.error("Error saving video:", error);
            } finally {
                setIsUploading(false);
            }
        } else {
            // Handle image upload
            if (!capturedImageUri || !capturedFilename) return;

            setIsUploading(true);

            try {
                const timestamp = new Date().getTime();
                const thumbnailPath = `screenshots/${userId}/${timestamp}.png`;

                // Create scene if it doesn't exist (with the screenshot as thumbnail)
                const currentSceneId = await createSceneIfNotExists(scene?.id, {
                    thumbnailPath,
                });

                if (!currentSceneId) {
                    console.error("Failed to create scene");
                    setIsUploading(false);
                    return;
                }

                // Update scene state if this is a newly created scene
                if (!scene?.id) {
                    setScene({
                        id: currentSceneId,
                        title: "",
                        vbId: vbId || null,
                        roomType: roomType || null,
                        thumbnailPath,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                    });
                }

                const client = createClient(token ?? "");
                const uploadUri = getPlatformFilePath(capturedImageUri);

                const uploadRes = await client.api.ar.screenshot.$post({
                    form: {
                        sceneId: currentSceneId,
                        thumbnailPath,
                        file: {
                            uri: uploadUri,
                            type: "image/png",
                            name: `${capturedFilename}.png`,
                        } as unknown as File,
                    },
                });

                if (!uploadRes.ok) {
                    console.error("Failed to upload screenshot");
                    setIsUploading(false);
                    return;
                }

                console.log("Screenshot saved and uploaded successfully");

                resetPreview();
            } catch (error) {
                console.error("Error uploading screenshot:", error);
            } finally {
                setIsUploading(false);
            }
        }
    };

    const handleVideoRecordOnError = (error: any) => {
        console.error("Video recording error:", error);
    };

    const handleStartVideoRecording = async () => {
        if (!navigatorRef.current) return;
        if (isRecording) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        try {
            const timestamp = new Date().getTime();
            const filename = `recording_${timestamp}`;
            await navigatorRef.current._startVideoRecording(
                filename,
                false,
                handleVideoRecordOnError,
            );
            setIsRecording(true);
        } catch {
            console.error("Error starting video recording");
        }
    };

    type RecordingStopResult = {
        success: boolean;
        url?: string;
        errorCode?: number;
    };

    const handleStopVideoRecording = async () => {
        if (!navigatorRef.current) return;
        if (!isRecording) return;

        const {
            ViroRecordingErrorConstants,
        } = require("@reactvision/react-viro");

        try {
            console.log("Stopping video recording...");
            const { success, url, errorCode }: RecordingStopResult =
                await navigatorRef.current._stopVideoRecording();
            console.log("Stop recording result:", { success, url, errorCode });
            if (!success) {
                switch (errorCode) {
                    case ViroRecordingErrorConstants.RECORD_ERROR_UNKNOWN:
                        console.error("Unknown recording error");
                        break;
                    case ViroRecordingErrorConstants.RECORD_ERROR_NO_PERMISSION:
                        console.error("No permission to record video");
                        break;
                    case ViroRecordingErrorConstants.RECORD_ERROR_INITIALIZATION:
                        console.error("Error initializing video recording");
                        break;
                    case ViroRecordingErrorConstants.RECORD_ERROR_WRITE_TO_FILE:
                        console.error("Error writing video to file");
                        break;
                    case ViroRecordingErrorConstants.RECORD_ERROR_ALREADY_RUNNING:
                        console.error("Video recording is already running");
                        break;
                    case ViroRecordingErrorConstants.RECORD_ERROR_ALREADY_STOPPED:
                        console.error("Video recording is already stopped");
                        break;
                    default:
                        console.error(
                            "Error stopping video recording:",
                            errorCode,
                        );
                }
                return;
            }

            console.log("Video recording stopped. File URL:", url);

            if (!url) {
                console.error("No video URL returned");
                setIsRecording(false);
                return;
            }

            // Store captured video info and show preview
            setCapturedVideoUri(url);
            setIsVideoPreview(true);
            previewSheetRef.current?.snapToIndex(0);
            setIsRecording(false);
        } catch {
            console.error("Error stopping video recording");
        }
    };

    const handleGestureGuideEnd = useCallback(() => {
        markARGestureGuideSeen();
    }, [markARGestureGuideSeen]);

    const handleObjectSelectedClose = useCallback(() => {
        objectSelectedSheetRef.current?.close();
        setSelectedARItem(null);
    }, []);

    return (
        <Box className="flex-1 bg-gray-100 relative">
            <Box className="flex-1 bg-black relative">
                {arEnabled && Device.isDevice && isFocused ? (
                    <ARView
                        ref={navigatorRef}
                        onModelClick={handleModelClick}
                    />
                ) : (
                    <Box className="flex-1 justify-center items-center">
                        <Text className="text-white text-center mt-4">
                            AR View is only available on physical devices.
                        </Text>
                    </Box>
                )}
                {!isFurnitureSheetOpen && <BackButton onPress={handleBack} />}
                {capturedImageUri ? (
                    <Box className="absolute inset-0 bg-gray-100">
                        <Image
                            source={{ uri: capturedImageUri }}
                            className="mt-8 w-full h-full object-cover rounded-md"
                            resizeMode="contain"
                            style={{
                                height:
                                    (Dimensions.get("window").height -
                                        previewSheetHeight) *
                                    0.85,
                            }}
                        />
                    </Box>
                ) : (
                    hasSeenARGestureGuide && (
                        <TouchableOpacity
                            className="absolute bottom-28 self-center justify-center items-center w-16 h-16 rounded-full bg-black/40"
                            onPress={
                                isRecording
                                    ? handleStopVideoRecording
                                    : handleTakeScreenshot
                            }
                            onLongPress={handleStartVideoRecording}
                        >
                            {isRecording ? (
                                <Ionicons name="stop" size={32} color="red" />
                            ) : (
                                <Ionicons
                                    name="camera"
                                    size={32}
                                    color="white"
                                />
                            )}
                        </TouchableOpacity>
                    )
                )}
            </Box>

            {!hasSeenARGestureGuide ? (
                <ArGestureGuide handleEnd={handleGestureGuideEnd} />
            ) : (
                <>
                    {/* Furniture list bottom sheet */}
                    <FurnitureListBottomSheet />

                    <ArScreenshotBottomSheet
                        previewSheetRef={previewSheetRef}
                        isUploading={isUploading}
                        handleRecolourRoom={handleRecolourRoom}
                        handleRetakePhoto={handleRetakePhoto}
                        handleSaveToGallery={handleSaveToGallery}
                        handleClosePreview={handleClosePreview}
                        setHeight={setPreviewSheetHeight}
                        isVideoPreview={isVideoPreview}
                    />

                    <ArObjectSelectedBottomSheet
                        sheetRef={objectSelectedSheetRef}
                        item={selectedARItem}
                        allItems={furnitureItems}
                        onVariantSelect={handleARVariantSelect}
                        onClose={handleObjectSelectedClose}
                    />
                    {!isFurnitureSheetOpen && (
                        <ArToolBar
                            onSaveScene={handleSaveScene}
                            onReset={handleReset}
                            isSaving={isSaving}
                        />
                    )}
                </>
            )}
            <ConfirmationModal
                showModal={exitModalVisible}
                setShowModal={() => {}}
                title="Keep your progress?"
                text="Save your changes before heading back."
                confirmLabel="Save & Exit"
                onConfirm={handleExitConfirm}
                onCancel={handleExitCancel}
            />
            <ConfirmationModal
                showModal={resetModalVisible}
                setShowModal={() => {}}
                title="Reset Scene?"
                text="This will remove all furniture from the scene."
                confirmLabel="Reset"
                onConfirm={handleResetConfirm}
                onCancel={handleResetCancel}
            />
        </Box>
    );
}
