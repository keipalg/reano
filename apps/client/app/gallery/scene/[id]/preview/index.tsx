import BackButton from "@/components/common/button/BackButton";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import PreviewLayout, {
    type PreviewAction,
    type PreviewLayoutRef,
} from "@/components/preview/PreviewLayout";
import { useGenerateMasks } from "@/hooks/recolouring/useGenerateMasks";
import { useSuggestColors } from "@/hooks/recolouring/useSuggestColors";
import { useAuthStore } from "@/store/authStore";
import { useFavoriteStore } from "@/store/favoriteStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import { useSceneStore } from "@/store/sceneStore";
import { useToastStore } from "@/store/toastStore";
import createClient from "@/utils/honoClient";
import { formatDateTime } from "@/utils/dateUtils";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";
import {
    deleteRecolouredImage,
    deleteScreenshot,
    deleteVideo,
    fetchRecolouredImagesBySceneId,
    fetchSceneThumbnailSignedUrl,
    fetchScreenshotsBySceneId,
    fetchVideosBySceneId,
    type RecolouredImageItem,
    type ScreenshotItem,
    type VideoItem,
} from "@/utils/galleryApi";
import * as FileSystem from "expo-file-system/legacy";
import { Image as ExpoImage } from "expo-image";
import * as MediaLibrary from "expo-media-library";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";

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

    const reset = useRecolouringStore((state) => state.reset);
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setImageMimeType = useRecolouringStore(
        (state) => state.setImageMimeType,
    );
    const screenshotIds = useFavoriteStore((s) => s.screenshotIds);
    const recolouredImageIds = useFavoriteStore((s) => s.recolouredImageIds);
    const addFavoriteToStore = useFavoriteStore((s) => s.addFavorite);
    const removeFavoriteFromStore = useFavoriteStore((s) => s.removeFavorite);
    const showToast = useToastStore((state) => state.show);

    const { generateMasks } = useGenerateMasks();
    const { suggestColors } = useSuggestColors();

    const [screenshots, setScreenshots] = useState<ScreenshotItem[]>([]);
    const [videos, setVideos] = useState<VideoItem[]>([]);
    const [recolouredImages, setRecolouredImages] = useState<
        RecolouredImageItem[]
    >([]);
    const [arPreviewUrl, setArPreviewUrl] = useState<string | null>(null);
    const [vbId, setVbId] = useState<string | null>(null);
    const [vbTitle, setVbTitle] = useState<string | null>(null);
    const [vbImageUrl, setVbImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isOpeningRecolour, setIsOpeningRecolour] = useState(false);
    const [showRecolourModal, setShowRecolourModal] = useState(false);
    const [showARModal, setShowARModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const initialIndex = parseInt(index || "0", 10);

    const previewRef = useRef<PreviewLayoutRef>(null);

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
                        setVbImageUrl(vbDetail.url || null);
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
                url: vbImageUrl || undefined,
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
        vbImageUrl,
        scene,
    ]);

    const [currentIndex, setCurrentIndex] = useState(initialIndex);

    useEffect(() => {
        allItems.forEach(({ url, type }) => {
            if (url && (type === "screenshot" || type === "recoloured")) {
                ExpoImage.prefetch(url);
            }
        });
    }, [allItems]);

    const currentItem = allItems[currentIndex];

    const handleDelete = () => {
        if (!currentItem || !token) return;
        setShowDeleteModal(true);
    };

    const handleConfirmDelete = async () => {
        if (!currentItem || !token) return;

        const itemType = currentItem.type;
        const itemId = currentItem.id;

        try {
            if (itemType === "screenshot") {
                await deleteScreenshot(token, itemId);
                setScreenshots((prev) => prev.filter((s) => s.id !== itemId));
            } else if (itemType === "video") {
                await deleteVideo(token, itemId);
                setVideos((prev) => prev.filter((v) => v.id !== itemId));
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
    };

    const isFavorite = (() => {
        if (!currentItem) return false;
        if (currentItem.type === "screenshot")
            return screenshotIds.has(currentItem.id);
        if (currentItem.type === "recoloured")
            return recolouredImageIds.has(currentItem.id);
        return false;
    })();

    const handleFavorite = async () => {
        if (!currentItem || !token) return;
        if (
            currentItem.type !== "screenshot" &&
            currentItem.type !== "recoloured"
        )
            return;
        const itemId = currentItem.id;
        const apiType =
            currentItem.type === "screenshot"
                ? "screenshot"
                : "recoloured-image";
        // Optimistic update
        if (isFavorite) {
            removeFavoriteFromStore(apiType, itemId);
        } else {
            addFavoriteToStore(apiType, itemId);
        }
        try {
            const client = createClient(token);
            if (isFavorite) {
                await client.api.gallery.favorites[":type"][":id"].$delete({
                    param: { type: apiType, id: itemId },
                });
            } else {
                await client.api.gallery.favorites[":type"][":id"].$post({
                    param: { type: apiType, id: itemId },
                });
            }
        } catch {
            // Rollback on failure
            if (isFavorite) {
                addFavoriteToStore(apiType, itemId);
            } else {
                removeFavoriteFromStore(apiType, itemId);
            }
        }
    };

    const handleDownload = async () => {
        if (!currentItem?.url) return;

        try {
            const fileExtension =
                currentItem.type === "video" ? ".mp4" : ".jpg";
            const localUri =
                FileSystem.cacheDirectory +
                `download_${Date.now()}${fileExtension}`;
            await FileSystem.downloadAsync(currentItem.url, localUri);

            const { status } = await MediaLibrary.requestPermissionsAsync();
            if (status === "granted") {
                await MediaLibrary.createAssetAsync(localUri);
                showToast("Saved to gallery!", "success");
            } else {
                showToast("Permission denied", "warning");
            }
        } catch (e) {
            console.error("Failed to save:", e);
            showToast("Failed to save to gallery", "warning");
        }
    };

    const handleOpenInRecolouring = () => {
        if (!currentItem?.url) return;
        setShowRecolourModal(true);
    };

    const handleConfirmRecolour = async () => {
        if (!currentItem?.url || isOpeningRecolour) return;
        setIsOpeningRecolour(true);
        try {
            reset();
            const mimeType = "image/jpeg";
            const dest =
                FileSystem.cacheDirectory + `recolour_${Date.now()}.jpg`;
            await FileSystem.downloadAsync(currentItem.url, dest);
            setImageUri(dest);
            setImageMimeType(mimeType);
            generateMasks({ uri: dest, mimeType });
            suggestColors({ uri: dest, mimeType });
            router.push("/recolouring/select-surface");
        } catch (e) {
            console.error("Failed to open in recolouring:", e);
        } finally {
            setIsOpeningRecolour(false);
        }
    };

    const handleOpenAR = () => {
        setShowARModal(true);
    };

    const handleConfirmAR = () => {
        router.push(`/ar?sceneId=${id}`);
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

    const getRightAction = (): PreviewAction | undefined => {
        if (!currentItem) return undefined;
        switch (currentItem.type) {
            case "screenshot":
            case "recoloured":
                return {
                    reanoIcon: "recolour",
                    reanoIconPressed: "recolour-active",
                    onPress: handleOpenInRecolouring,
                    disabled: isOpeningRecolour,
                    label: "Recolour",
                };
            case "video":
                return {
                    reanoIcon: "play",
                    reanoIconPressed: "play-active",
                    onPress: () => previewRef.current?.play(),
                    label: "Play",
                };
            case "ar-preview":
                return {
                    reanoIcon: "ar-view",
                    reanoIconPressed: "ar-view-active",
                    onPress: handleOpenAR,
                    label: "Open AR",
                };
            case "visionboard":
                return {
                    reanoIcon: "styles-lined",
                    reanoIconPressed: "styles-solid",
                    label: "Styles",
                    onPress: () =>
                        vbId &&
                        router.push(
                            `/styleBoard?id=${vbId}&roomType=${scene?.roomType}`,
                        ),
                };
        }
    };

    const getCenterActions = (): [PreviewAction, PreviewAction] | undefined => {
        if (!currentItem) return undefined;

        const hasDownload =
            currentItem.type === "screenshot" ||
            currentItem.type === "video" ||
            currentItem.type === "recoloured";

        const isFavoritable =
            currentItem.type === "screenshot" ||
            currentItem.type === "recoloured";

        return [
            {
                reanoIcon: "download",
                reanoIconPressed: "download-active",
                onPress: handleDownload,
                disabled: !hasDownload,
                label: "Save",
            },
            {
                reanoIcon: isFavorite ? "heart-active" : "heart",
                onPress: handleFavorite,
                disabled: !isFavoritable,
                label: "Like",
            },
        ];
    };

    if (isLoading) {
        return <PreviewLayout title="Loading..." />;
    }

    if (!currentItem) {
        return <PreviewLayout title="No Items" />;
    }

    return (
        <View style={{ flex: 1 }}>
            <BackButton />
            <PreviewLayout
                ref={previewRef}
                title={scene?.title}
                subtitle={formatDateTime(currentItem.createdAt)}
                imageUrl={
                    currentItem.type !== "video" ? currentItem.url : undefined
                }
                videoUrl={
                    currentItem.type === "video" ? currentItem.url : undefined
                }
                leftAction={{
                    reanoIcon: "delete",
                    reanoIconPressed: "delete-active",
                    onPress: handleDelete,
                    label: "Delete",
                }}
                centerActions={getCenterActions()}
                centerActionsEnclosed
                rightAction={getRightAction()}
                onSwipeLeft={handleNext}
                onSwipeRight={handlePrevious}
            />
            <ConfirmationModal
                showModal={showRecolourModal}
                setShowModal={setShowRecolourModal}
                title="Open in Recolour Mode?"
                text={"Preview different paint looks\ndirectly on the room"}
                confirmLabel="Confirm"
                onConfirm={handleConfirmRecolour}
            />
            <ConfirmationModal
                showModal={showARModal}
                setShowModal={setShowARModal}
                title="Open in AR?"
                text="Jump back into this scene and keep exploring your space."
                confirmLabel="Confirm"
                onConfirm={handleConfirmAR}
            />
            <ConfirmationModal
                showModal={showDeleteModal}
                setShowModal={setShowDeleteModal}
                title="Delete Item"
                text={`Are you sure you want to delete this ${currentItem.type}?`}
                confirmLabel="Delete"
                onConfirm={handleConfirmDelete}
                variant="delete"
            />
            {isOpeningRecolour && (
                <View className="absolute inset-0 bg-black/50 items-center justify-center">
                    <ActivityIndicator size="large" color="#fff" />
                </View>
            )}
        </View>
    );
};

export default Preview;
