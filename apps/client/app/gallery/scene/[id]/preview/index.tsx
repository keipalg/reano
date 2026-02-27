import { useEffect, useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Linking, Share } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuthStore } from "@/store/authStore";
import { useSceneStore } from "@/store/sceneStore";
import {
    fetchScreenshotsBySceneId,
    fetchVideosBySceneId,
    fetchRecolouredImagesBySceneId,
    deleteScreenshot,
    deleteRecolouredImage,
    type ScreenshotItem,
    type VideoItem,
    type RecolouredImageItem,
    fetchSceneThumbnailSignedUrl,
} from "@/utils/galleryApi";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import PreviewLayout from "@/components/preview/PreviewLayout";

type ItemType =
    | "screenshot"
    | "video"
    | "ar-preview"
    | "recoloured"
    | "visionboard";

type GalleryItem = {
    id: string;
    type: ItemType;
    url?: string;
    createdAt: string;
    title: string;
};

const Preview = () => {
    const { id, index } = useLocalSearchParams<{ id: string; index: string }>();
    const router = useRouter();
    const token = useAuthStore((state) => state.token);
    const scenes = useSceneStore((state) => state.scenes);
    const setSelectedVisionBoardId = useVisionBoardStore(
        (state) => state.setSelectedVisionBoardId,
    );

    const [screenshots, setScreenshots] = useState<ScreenshotItem[]>([]);
    const [videos, setVideos] = useState<VideoItem[]>([]);
    const [recolouredImages, setRecolouredImages] = useState<
        RecolouredImageItem[]
    >([]);
    const [arPreviewUrl, setArPreviewUrl] = useState<string | null>(null);
    const [vbId, setVbId] = useState<string | null>(null);
    const [vbTitle, setVbTitle] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const initialIndex = parseInt(index || "0", 10);

    const scene = useMemo(() => {
        return scenes.find((s) => s.id === id);
    }, [scenes, id]);

    useEffect(() => {
        const loadAllItems = async () => {
            if (!token || !id) return;

            try {
                const [ss, vb, rc, arUrl] = await Promise.all([
                    fetchScreenshotsBySceneId(token, id),
                    fetchVideosBySceneId(token, id),
                    fetchRecolouredImagesBySceneId(token, id),
                    fetchSceneThumbnailSignedUrl(token, id).catch(() => null),
                ]);
                setScreenshots(ss);
                setVideos(vb);
                setRecolouredImages(rc);
                setArPreviewUrl(arUrl);

                if (scene?.vbId) {
                    try {
                        const vbDetail = await fetchVisionBoardDetail(
                            token,
                            scene.vbId,
                        );
                        setVbId(vbDetail.id);
                        setVbTitle(vbDetail.title);
                    } catch (e) {
                        console.error("Failed to load vision board:", e);
                    }
                }
            } catch (e) {
                console.error("Failed to load items:", e);
            } finally {
                setIsLoading(false);
            }
        };

        loadAllItems();
    }, [token, id, scene?.vbId]);

    const allItems: GalleryItem[] = useMemo(() => {
        const items: GalleryItem[] = [];

        screenshots.forEach((s) => {
            items.push({
                id: s.id,
                type: "screenshot",
                url: s.url,
                createdAt: s.createdAt,
                title: "Screenshot",
            });
        });

        videos.forEach((v) => {
            items.push({
                id: v.id,
                type: "video",
                url: v.url,
                createdAt: v.createdAt,
                title: "Video",
            });
        });

        if (arPreviewUrl) {
            items.push({
                id: "ar-preview",
                type: "ar-preview",
                url: arPreviewUrl,
                createdAt:
                    scene?.updatedAt ||
                    scene?.createdAt ||
                    new Date().toISOString(),
                title: "AR Preview",
            });
        }

        recolouredImages.forEach((r) => {
            items.push({
                id: r.id,
                type: "recoloured",
                url: r.url,
                createdAt: r.createdAt,
                title: "Recoloured",
            });
        });

        if (vbId && vbTitle) {
            items.push({
                id: vbId,
                type: "visionboard",
                createdAt: scene?.createdAt || new Date().toISOString(),
                title: vbTitle,
            });
        }

        return items.sort(
            (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
        );
    }, [
        screenshots,
        videos,
        recolouredImages,
        arPreviewUrl,
        vbId,
        vbTitle,
        scene,
    ]);

    const [currentIndex, setCurrentIndex] = useState(initialIndex);

    const currentItem = allItems[currentIndex];

    const handleDelete = () => {
        if (!currentItem || !token) return;

        const itemType = currentItem.type;
        const itemId = currentItem.id;

        Alert.alert(
            "Delete Item",
            `Are you sure you want to delete this ${itemType}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            if (
                                itemType === "screenshot" ||
                                itemType === "video"
                            ) {
                                await deleteScreenshot(token, itemId);
                                setScreenshots((prev) =>
                                    prev.filter((s) => s.id !== itemId),
                                );
                                setVideos((prev) =>
                                    prev.filter((v) => v.id !== itemId),
                                );
                            } else if (itemType === "recoloured") {
                                await deleteRecolouredImage(token, itemId);
                                setRecolouredImages((prev) =>
                                    prev.filter((r) => r.id !== itemId),
                                );
                            }
                            if (currentIndex > 0) {
                                setCurrentIndex((prev) => prev - 1);
                            }
                        } catch (e) {
                            console.error("Failed to delete:", e);
                        }
                    },
                },
            ],
        );
    };

    const handleFavorite = () => {
        // TODO: Implement favorite functionality
        Alert.alert("Favorite", "Added to favorites!");
    };

    const handleDownload = async () => {
        if (!currentItem?.url) return;

        try {
            await Share.share({
                url: currentItem.url,
                message: `Check out this ${currentItem.type}!`,
            });
        } catch (e) {
            console.error("Failed to share:", e);
        }
    };

    const handleRightAction = () => {
        if (!currentItem) return;

        switch (currentItem.type) {
            case "screenshot":
            case "recoloured":
                // Open recolored screen - TODO
                break;
            case "video":
                if (currentItem.url) {
                    Linking.openURL(currentItem.url);
                }
                break;
            case "ar-preview":
                router.push("/ar");
                break;
            case "visionboard":
                if (vbId) {
                    setSelectedVisionBoardId(vbId);
                    router.push("/ar");
                }
                break;
        }
    };

    const getRightActionIcon = (): keyof typeof Ionicons.glyphMap => {
        if (!currentItem) return "ellipsis-horizontal";
        switch (currentItem.type) {
            case "screenshot":
            case "recoloured":
                return "color-palette-outline";
            case "video":
                return "play-circle-outline";
            case "ar-preview":
                return "scan-outline";
            case "visionboard":
                return "grid-outline";
            default:
                return "ellipsis-horizontal";
        }
    };

    const getCenterActions = ():
        | [
              import("@/components/preview/PreviewLayout").PreviewAction,
              import("@/components/preview/PreviewLayout").PreviewAction,
          ]
        | undefined => {
        if (!currentItem) return undefined;

        const hasDownload =
            currentItem.type === "screenshot" ||
            currentItem.type === "video" ||
            currentItem.type === "recoloured";

        return [
            {
                icon: "heart-outline",
                onPress: handleFavorite,
                disabled: false,
            },
            {
                icon: "download-outline",
                onPress: handleDownload,
                disabled: !hasDownload,
            },
        ];
    };

    const handlePrevious = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1);
        }
    };

    const handleNext = () => {
        if (currentIndex < allItems.length - 1) {
            setCurrentIndex((prev) => prev + 1);
        }
    };

    if (isLoading) {
        return <PreviewLayout title="Loading..." />;
    }

    if (!currentItem) {
        return <PreviewLayout title="No Items" />;
    }

    return (
        <PreviewLayout
            title={`${currentItem.title} (${currentIndex + 1}/${allItems.length})`}
            imageUrl={
                currentItem.type === "visionboard" ? undefined : currentItem.url
            }
            leftAction={{
                icon: "trash-outline",
                onPress: handleDelete,
            }}
            centerActions={getCenterActions()}
            rightAction={{
                icon: getRightActionIcon(),
                onPress: handleRightAction,
            }}
            onSwipeLeft={handleNext}
            onSwipeRight={handlePrevious}
        />
    );
};

export default Preview;
