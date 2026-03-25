import {
    useRef,
    useState,
    forwardRef,
    useImperativeHandle,
    useEffect,
} from "react";
import { Dimensions, ActivityIndicator, Pressable } from "react-native";
import { Image } from "expo-image";
import * as FileSystem from "expo-file-system/legacy";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as Haptics from "expo-haptics";
import Ionicons from "@expo/vector-icons/Ionicons";
import { VideoView, useVideoPlayer } from "expo-video";
import { useRouter } from "expo-router";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { useAuthStore } from "@/store/authStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import { useToastStore } from "@/store/toastStore";
import { ArScreenshotBottomSheet } from "@/components/ar/bottomsheet/ArScreenshotBottomSheet";
import { uploadVideo } from "@/utils/galleryApi";
import createClient from "@/utils/honoClient";
import { getPlatformFilePath } from "@/utils/filePath";
import BottomSheet from "@gorhom/bottom-sheet";
import type { SceneItem } from "@/utils/galleryApi";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box } from "../ui/box";

type ArCameraControlsRef = {
    closePreview: () => void;
};

type ArCameraControlsProps = {
    navigatorRef: React.RefObject<any>;
    scene: SceneItem | null;
    createSceneId: (
        sceneId?: string | null,
        options?: { thumbnailPath?: string },
    ) => Promise<string | undefined>;
    isVisible: boolean;
    onPreviewOpen?: (isOpen: boolean) => void;
};

type RecordingStopResult = {
    success: boolean;
    url?: string;
    errorCode?: number;
};

export const ArCameraControls = forwardRef<
    ArCameraControlsRef,
    ArCameraControlsProps
>(({ navigatorRef, scene, createSceneId, isVisible, onPreviewOpen }, ref) => {
    const token = useAuthStore((state) => state.token);
    const userId = useAuthStore((state) => state.user?.id);
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setImageMimeType = useRecolouringStore(
        (state) => state.setImageMimeType,
    );
    const setSceneId = useRecolouringStore((state) => state.setSceneId);
    const showToast = useToastStore((state) => state.show);
    const router = useRouter();

    const [isRecording, setIsRecording] = useState(false);
    const [capturedImageUri, setCapturedImageUri] = useState<string | null>(
        null,
    );
    const [capturedFilename, setCapturedFilename] = useState<string>("");
    const [capturedVideoUri, setCapturedVideoUri] = useState<string | null>(
        null,
    );
    const [isVideoPreview, setIsVideoPreview] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [previewSheetHeight, setPreviewSheetHeight] = useState(0);
    const [justCaptured, setJustCaptured] = useState(false);
    const [isVideoLoading, setIsVideoLoading] = useState(false);
    const previewSheetRef = useRef<BottomSheet>(null);
    const { top } = useSafeAreaInsets();

    const videoPlayer = useVideoPlayer(capturedVideoUri || "", (player) => {
        player.loop = false;
        if (capturedVideoUri) {
            player.play();
        }
    });

    useEffect(() => {
        if (capturedVideoUri && videoPlayer) {
            setIsVideoLoading(true);
            const checkStatus = setInterval(() => {
                if (videoPlayer.status === "readyToPlay") {
                    setIsVideoLoading(false);
                    videoPlayer.play();
                    clearInterval(checkStatus);
                }
            }, 100);

            return () => clearInterval(checkStatus);
        }
    }, [capturedVideoUri, videoPlayer]);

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

            setCapturedImageUri(result.url);
            setCapturedFilename(filename);
            setJustCaptured(true);
            previewSheetRef.current?.snapToIndex(0);
            onPreviewOpen?.(true);
        } catch (error) {
            console.error("Error taking screenshot:", error);
        }
    };

    const handleRecolourRoom = async () => {
        if (!capturedImageUri) return;

        const srcUri = getPlatformFilePath(capturedImageUri);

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
        setIsSaved(false);
        setJustCaptured(false);
        onPreviewOpen?.(false);
    };

    useImperativeHandle(ref, () => ({
        closePreview: resetPreview,
    }));

    const handleSaveToGallery = async () => {
        if (isVideoPreview) {
            if (!capturedVideoUri) return;

            setIsUploading(true);

            try {
                const currentSceneId = await createSceneId(scene?.id);

                if (!currentSceneId) {
                    console.error("Failed to create scene for video");
                    setIsUploading(false);
                    return;
                }

                try {
                    await uploadVideo(token!, currentSceneId, capturedVideoUri);
                    showToast("Video saved to gallery", "success");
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
            if (!capturedImageUri || !capturedFilename) return;

            setIsUploading(true);

            try {
                const timestamp = new Date().getTime();
                const thumbnailPath = `screenshots/${userId}/${timestamp}.png`;

                const currentSceneId = await createSceneId(scene?.id, {
                    thumbnailPath,
                });

                if (!currentSceneId) {
                    console.error("Failed to create scene");
                    setIsUploading(false);
                    return;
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

                showToast("Screenshot saved to gallery", "success");

                setIsSaved(true);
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

            setCapturedVideoUri(url);
            setIsVideoPreview(true);
            previewSheetRef.current?.snapToIndex(0);
            setIsRecording(false);
            onPreviewOpen?.(true);
        } catch {
            console.error("Error stopping video recording");
        }
    };

    if (!isVisible) {
        return null;
    }

    const imageBoxTop = top + 30;

    return (
        <>
            {capturedImageUri ? (
                <Box className="absolute inset-0 bg-reano-neutral-0">
                    <Box className="absolute inset-0 justify-center items-center bg-reano-neutral-70/70 shadow-md">
                        <Box
                            className="absolute self-center rounded-2xl overflow-hidden"
                            style={{
                                top: imageBoxTop,
                                aspectRatio:
                                    Dimensions.get("window").width /
                                    Dimensions.get("window").height,
                                height:
                                    (Dimensions.get("window").height -
                                        previewSheetHeight -
                                        imageBoxTop) *
                                    0.90,
                            }}
                        >
                            <Image
                                source={{ uri: capturedImageUri }}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                }}
                            />
                        </Box>
                    </Box>
                </Box>
            ) : capturedVideoUri ? (
                <Box className="absolute inset-0 bg-reano-neutral-0">
                    <Box className="absolute inset-0 justify-center items-center bg-reano-neutral-70/70 shadow-md">
                        <Box
                            className="absolute self-center ml-auto mr-auto bg-black rounded-2xl overflow-hidden"
                            style={{
                                top: imageBoxTop,
                                height:
                                    (Dimensions.get("window").height -
                                        previewSheetHeight -
                                        imageBoxTop) *
                                    0.90,
                                aspectRatio: 9 / 16,
                            }}
                        >
                            <VideoView
                                player={videoPlayer}
                                style={{ width: "100%", height: "100%" }}
                                contentFit="contain"
                                nativeControls={true}
                            />
                            {isVideoLoading && (
                                <ActivityIndicator
                                    size="large"
                                    color="#fff"
                                    style={{ position: "absolute" }}
                                />
                            )}
                        </Box>
                    </Box>
                </Box>
            ) : (
                <Pressable
                    className="absolute bottom-32 self-center justify-center items-center w-16 h-16 rounded-full border-2 border-reano-neutral-100 bg-reano-neutral-30/80"
                    style={({ pressed }) => [
                        pressed && {
                            backgroundColor: "#FFF0E0",
                            borderColor: "#FF9540",
                        },
                        !pressed && {
                            backgroundColor: "rgba(255,255,255,0.13)",
                        },
                    ]}
                    onPress={
                        isRecording
                            ? handleStopVideoRecording
                            : handleTakeScreenshot
                    }
                    onLongPress={handleStartVideoRecording}
                >
                    {({ pressed }) =>
                        isRecording ? (
                            <Ionicons name="stop" size={28} color="red" />
                        ) : (
                            <ReanoIcon
                                name="camera"
                                size={28}
                                color={pressed ? "#000" : "#fff"}
                            />
                        )
                    }
                </Pressable>
            )}

            <ArScreenshotBottomSheet
                previewSheetRef={previewSheetRef}
                isUploading={isUploading}
                isSaved={isSaved}
                justCaptured={justCaptured}
                handleRecolourRoom={handleRecolourRoom}
                handleRetakePhoto={handleRetakePhoto}
                handleSaveToGallery={handleSaveToGallery}
                handleClosePreview={handleClosePreview}
                setHeight={setPreviewSheetHeight}
                isVideoPreview={isVideoPreview}
            />
        </>
    );
});
