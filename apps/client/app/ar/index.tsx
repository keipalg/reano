import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Platform, TouchableOpacity, Image, Dimensions } from "react-native";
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
    type SceneItem,
} from "@/utils/galleryApi";
import * as Haptics from "expo-haptics";
import BackButton from "@/components/common/button/BackButton";
import { useARFurnitureStore } from "@/store/arStore";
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

export default function ARScreen() {
    const { vbId, sceneId } = useLocalSearchParams<{
        vbId?: string;
        sceneId?: string;
    }>();
    const navigatorRef = useRef<any>(null);
    const arEnabled = process.env.EXPO_PUBLIC_ENABLE_AR === "true";
    const token = useAuthStore((state) => state.token);
    const userId = useAuthStore((state) => state.user?.id);
    const [isRecording, setIsRecording] = useState(false);
    const [scene, setScene] = useState<SceneItem | null>(null);
    const isFocused = useIsFocused();
    const hasSeenARGestureGuide = useOnboardingStore((state) => state.hasSeenARGestureGuide);
    const markARGestureGuideSeen = useOnboardingStore((state) => state.markARGestureGuideSeen);
    const clearAll = useARFurnitureStore((state) => state.clearAll);
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const replaceFurniture = useARFurnitureStore(
        (state) => state.replaceFurniture,
    );
    const isFurnitureSheetOpen = useARFurnitureStore(
        (state) => state.isFurnitureSheetOpen,
    );
    const hasInitialized = useRef(false);
    const router = useRouter();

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
        const srcUri =
            Platform.OS === "android" && !capturedImageUri.startsWith("file://")
                ? "file://" + capturedImageUri
                : capturedImageUri;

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
                const timestamp = new Date().getTime();
                const thumbnailPath = `videos/${userId}/${timestamp}.mp4`;

                let currentSceneId = scene?.id;

                if (!currentSceneId) {
                    let sceneTitle = "Untitled Scene";
                    let roomTypeId: string | undefined;
                    const selectedVbId = vbId || scene?.vbId;
                    if (selectedVbId && token) {
                        try {
                            const vbDetail = await fetchVisionBoardDetail(
                                token,
                                selectedVbId,
                            );
                            const roomTypeName = vbDetail.roomTypes[0]?.name;
                            sceneTitle = roomTypeName
                                ? `${vbDetail.title} - ${roomTypeName}`
                                : vbDetail.title;
                            roomTypeId = vbDetail.roomTypes[0]?.id;
                        } catch (e) {
                            console.error("Failed to fetch VB details:", e);
                        }
                    }

                    const client = createClient(token ?? "");
                    const sceneRes = await client.api.ar.scene.$post({
                        json: {
                            title: sceneTitle,
                            roomType: roomTypeId,
                            thumbnailPath,
                        },
                    });

                    if (!sceneRes.ok) {
                        console.error("Failed to create scene for video");
                        console.error(await sceneRes.text());
                        setIsUploading(false);
                        return;
                    }

                    const { id } = await sceneRes.json();
                    currentSceneId = id;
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
                const client = createClient(token ?? "");
                const timestamp = new Date().getTime();
                const thumbnailPath = `screenshots/${userId}/${timestamp}.png`;

                let currentSceneId = scene?.id;

                if (!currentSceneId) {
                    let sceneTitle = "Untitled Scene";
                    let roomTypeId: string | undefined;
                    const selectedVbId = vbId || scene?.vbId;
                    if (selectedVbId && token) {
                        try {
                            const vbDetail = await fetchVisionBoardDetail(
                                token,
                                selectedVbId,
                            );
                            const roomTypeName = vbDetail.roomTypes[0]?.name;
                            sceneTitle = roomTypeName
                                ? `${vbDetail.title} - ${roomTypeName}`
                                : vbDetail.title;
                            roomTypeId = vbDetail.roomTypes[0]?.id;
                        } catch (e) {
                            console.error("Failed to fetch VB details:", e);
                        }
                    }

                    const sceneRes = await client.api.ar.scene.$post({
                        json: {
                            title: sceneTitle,
                            roomType: roomTypeId,
                            thumbnailPath,
                        },
                    });

                    if (!sceneRes.ok) {
                        console.error("Failed to create scene");
                        console.error(await sceneRes.text());
                        setIsUploading(false);
                        return;
                    }

                    const { id } = await sceneRes.json();
                    currentSceneId = id;
                }

                const uploadUri =
                    Platform.OS === "android"
                        ? "file://" + capturedImageUri
                        : capturedImageUri;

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
                {!isFurnitureSheetOpen && <BackButton />}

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
                                <Ionicons name="camera" size={32} color="white" />
                            )}
                        </TouchableOpacity>
                    )
                )}
            </Box>

            {!hasSeenARGestureGuide ? (
                <ArGestureGuide
                    handleEnd={handleGestureGuideEnd}
                />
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
                </>
            )}
        </Box>
    );
}
