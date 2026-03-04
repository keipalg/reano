import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { Platform, TouchableOpacity } from "react-native";
import * as Device from "expo-device";
import { useIsFocused } from "@react-navigation/native";

import FurnitureListBottomSheet from "@/components/furnitureList/furnitureListBottomSheet";
import { Text } from "@/components/ui/text";
import { Box } from "@/components/ui/box";
import { useRef, useState, useEffect } from "react";
import ARView from "@/components/ar/arView";
import createClient from "@/utils/honoClient";
import { useAuthStore } from "@/store/authStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";
import { fetchSceneById, uploadVideo, type SceneItem } from "@/utils/galleryApi";
import * as Haptics from "expo-haptics";
import BackButton from "@/components/common/button/BackButton";
import { useARFurnitureStore } from "@/store/arStore";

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
    const clearAll = useARFurnitureStore((state) => state.clearAll);
    const hasInitialized = useRef(false);

    useEffect(() => {
        if (isFocused && !hasInitialized.current) {
            hasInitialized.current = true;
            clearAll();
        }
    }, [isFocused, clearAll]);

    useEffect(() => {
        const loadScene = async () => {
            if (!sceneId || !token) return;
            try {
                const sceneData = await fetchSceneById(token, sceneId);
                if (sceneData) {
                    setScene(sceneData);
                    if (sceneData.vbId) {
                        useVisionBoardStore.getState().setSelectedVisionBoardId(sceneData.vbId);
                    }
                }
            } catch (e) {
                console.error("Failed to load scene:", e);
            }
        };
        loadScene();
    }, [sceneId, token]);

    const handleTakeScreenshot = async () => {
        if (!navigatorRef.current) return;

        try {
            const timestamp = new Date().getTime();
            const filename = `screenshot_${timestamp}`;
            const result = await navigatorRef.current._takeScreenshot(
                filename,
                true,
            );

            if (!result?.success || !result?.url) {
                return;
            }

            const sourceUri = result.url;
            const client = createClient(token ?? "");

            const thumbnailPath = `screenshots/${userId}/${timestamp}.png`;

            let currentSceneId = scene?.id;

            if (!currentSceneId) {
                let sceneTitle = "Untitled Scene";
                let roomTypeId: string | undefined;
                const selectedVbId = vbId || scene?.vbId;
                if (selectedVbId && token) {
                    try {
                        const vbDetail = await fetchVisionBoardDetail(token, selectedVbId);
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
                    return;
                }

                const { id } = await sceneRes.json();
                currentSceneId = id;
            }

            const uploadUri =
                Platform.OS === "android" ? "file://" + sourceUri : sourceUri;

            const uploadRes = await client.api.ar.screenshot.$post({
                form: {
                    sceneId: currentSceneId,
                    thumbnailPath,
                    file: {
                        uri: uploadUri,
                        type: "image/png",
                        name: `${filename}.png`,
                    } as unknown as File,
                },
            });

            if (!uploadRes.ok) {
                console.error("Failed to upload screenshot");
                return;
            }

            console.log("Screenshot saved and uploaded successfully");
        } catch (error) {
            console.error("Error taking screenshot:", error);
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

            const videoUri = url;
            const timestamp = new Date().getTime();
            const client = createClient(token ?? "");

            const thumbnailPath = `videos/${userId}/${timestamp}.mp4`;

            let currentSceneId = scene?.id;

            if (!currentSceneId) {
                let sceneTitle = "Untitled Scene";
                let roomTypeId: string | undefined;
                const selectedVbId = vbId || scene?.vbId;
                if (selectedVbId && token) {
                    try {
                        const vbDetail = await fetchVisionBoardDetail(token, selectedVbId);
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
                    console.error("Failed to create scene for video");
                    console.error(await sceneRes.text());
                    setIsRecording(false);
                    return;
                }

                const { id } = await sceneRes.json();
                currentSceneId = id;
            }

            try {
                await uploadVideo(token!, currentSceneId, videoUri);
                console.log("Video uploaded successfully");
            } catch (uploadError) {
                console.error("Failed to upload video:", uploadError);
            }

            setIsRecording(false);
        } catch {
            console.error("Error stopping video recording");
        }
    };

    return (
        <Box className="flex-1 bg-gray-100">
            <Box className="flex-1 bg-black relative">
                {arEnabled && Device.isDevice ? (
                    <ARView ref={navigatorRef} />
                ) : (
                    <Box className="flex-1 justify-center items-center">
                        <Text className="text-white text-center mt-4">
                            AR View is only available on physical devices.
                        </Text>
                    </Box>
                )}
                <BackButton />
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
            </Box>

            {/* Furniture list bottom sheet */}
            <FurnitureListBottomSheet />
        </Box>
    );
}
