import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { HStack } from "@/components/ui/hstack";
import { Grid, GridItem } from "@/components/ui/grid";
import { Image } from "@/components/ui/image";
import { Pressable } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { ReanoIconName } from "@/components/common/icons/ReanoIcon";
import BackButton from "@/components/common/button/BackButton";
import { useAuthStore } from "@/store/authStore";
import { useSceneStore } from "@/store/sceneStore";
import {
    fetchScreenshotsBySceneId,
    fetchVideosBySceneId,
    fetchRecolouredImagesBySceneId,
    type ScreenshotItem,
    type VideoItem,
    type RecolouredImageItem,
} from "@/utils/galleryApi";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";
import {
    resolveGalleryThumbnailBatch,
    downloadAndCacheGalleryThumbnail,
    type GalleryThumbnailItem,
} from "@/utils/thumbnailCache";

export type GalleryItem = {
    id: string;
    type: "screenshot" | "video" | "ar-preview" | "recoloured" | "visionboard";
    url?: string;
    createdAt: string;
    title: string;
};

const SceneDetail = () => {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { top } = useSafeAreaInsets();
    const token = useAuthStore((state) => state.token);
    const scenes = useSceneStore((state) => state.scenes);

    const [screenshots, setScreenshots] = useState<ScreenshotItem[]>([]);
    const [videos, setVideos] = useState<VideoItem[]>([]);
    const [recolouredImages, setRecolouredImages] = useState<
        RecolouredImageItem[]
    >([]);
    const [vbImageUrl, setVbImageUrl] = useState<string | null>(null);
    const [vbTitle, setVbTitle] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [thumbnailCache, setThumbnailCache] = useState<Map<string, string>>(
        new Map(),
    );

    const scene = useMemo(() => {
        return scenes.find((s) => s.id === id);
    }, [scenes, id]);

    useEffect(() => {
        const loadAllItems = async () => {
            if (!token || !id) return;

            try {
                const [ss, vb, rc] = await Promise.all([
                    fetchScreenshotsBySceneId(token, id),
                    fetchVideosBySceneId(token, id),
                    fetchRecolouredImagesBySceneId(token, id),
                ]);
                setScreenshots(ss);
                setVideos(vb);

                if (scene?.vbId) {
                    try {
                        const vbDetail = await fetchVisionBoardDetail(
                            token,
                            scene.vbId,
                        );
                        setVbTitle(vbDetail.title);
                        setVbImageUrl(vbDetail.url || null);
                    } catch (e) {
                        console.log("Failed to load vision board:", e);
                    }
                }
                setRecolouredImages(rc);

                // Build thumbnail items for caching
                const thumbnailItems: GalleryThumbnailItem[] = [
                    ...ss.map((s) => ({
                        id: s.id,
                        path: s.path,
                        url: s.url,
                    })),
                    ...rc.map((r) => ({
                        id: r.id,
                        path: r.path,
                        url: r.url,
                    })),
                ];

                // Resolve cached thumbnails
                const cachedThumbnails =
                    await resolveGalleryThumbnailBatch(thumbnailItems);
                setThumbnailCache(cachedThumbnails);

                // Cache missing thumbnails in background
                thumbnailItems.forEach((item) => {
                    if (!cachedThumbnails.has(item.id)) {
                        downloadAndCacheGalleryThumbnail(
                            item.id,
                            item.path,
                            item.url,
                        ).catch(() => {});
                    }
                });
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

        if (scene?.thumbnailUrl) {
            items.push({
                id: "ar-preview",
                type: "ar-preview",
                url: scene.thumbnailUrl,
                createdAt: scene.updatedAt || scene.createdAt,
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

        if (scene?.vbId && vbTitle) {
            items.push({
                id: scene.vbId,
                type: "visionboard",
                url: vbImageUrl || undefined,
                createdAt: scene.createdAt,
                title: vbTitle,
            });
        }

        return items.sort(
            (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
        );
    }, [screenshots, videos, recolouredImages, scene, vbTitle, vbImageUrl]);

    const getItemIcon = (type: GalleryItem["type"]): ReanoIconName => {
        switch (type) {
            case "screenshot":
                return "gallery-lined";
            case "video":
                return "play";
            case "ar-preview":
                return "ar-view";
            case "recoloured":
                return "recolour";
            case "visionboard":
                return "styles-lined";
            default:
                return "gallery-lined";
        }
    };

    const gridItems = allItems.map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        imageUrl: thumbnailCache.get(item.id) || item.url,
        icon: getItemIcon(item.type),
    }));

    const handleItemPress = (index: number, type: GalleryItem["type"]) => {
        if (type === "recoloured") {
            const item = allItems[index];
            router.push(`/gallery/recolour/${item.id}`);
        } else {
            router.push(`/gallery/scene/${id}/preview?index=${index}`);
        }
    };

    return (
        <ScrollView className="flex-1 bg-white">
            <BackButton />

            <Box className="py-4 px-8 pb-4" style={{ paddingTop: top + 72 }}>
                <Heading className="text-2xl text-black font-bold mb-2">
                    {scene?.title || "Scene"}
                </Heading>
                <Text className="text-gray-600 mb-4">
                    {allItems.length} item{allItems.length !== 1 ? "s" : ""}
                </Text>

                {isLoading ? (
                    <HStack className="justify-center py-12">
                        <ActivityIndicator size="large" />
                    </HStack>
                ) : allItems.length === 0 ? (
                    <Box className="py-12 items-center">
                        <Text className="text-gray-500 text-center">
                            No items yet.
                        </Text>
                    </Box>
                ) : (
                    <Grid
                        className="gap-4"
                        _extra={{ className: "grid-cols-3" }}
                    >
                        {gridItems.map((item, index) => (
                            <GridItem
                                key={`${item.type}-${item.id}`}
                                _extra={{ className: "col-span-1" }}
                            >
                                <Pressable
                                    onPress={() =>
                                        handleItemPress(index, item.type)
                                    }
                                    className="aspect-[98/111]"
                                >
                                    <Box className="w-full h-full bg-gray-200 rounded-md overflow-hidden relative">
                                        {item.imageUrl ? (
                                            <Image
                                                source={{ uri: item.imageUrl }}
                                                alt={item.title}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <Box className="flex-1 justify-center items-center">
                                                <ReanoIcon
                                                    name={item.icon}
                                                    size={32}
                                                    color="#6b7280"
                                                />
                                            </Box>
                                        )}
                                        <Box className="absolute bottom-2 right-2">
                                            <ReanoIcon
                                                name={item.icon}
                                                size={20}
                                                color="white"
                                            />
                                        </Box>
                                    </Box>
                                </Pressable>
                            </GridItem>
                        ))}
                    </Grid>
                )}
            </Box>
        </ScrollView>
    );
};

export default SceneDetail;
