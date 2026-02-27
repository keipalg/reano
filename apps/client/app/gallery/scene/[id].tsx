import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { HStack } from "@/components/ui/hstack";
import { Grid, GridItem } from "@/components/ui/grid";
import { Image } from "@/components/ui/image";
import { Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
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
    const token = useAuthStore((state) => state.token);
    const scenes = useSceneStore((state) => state.scenes);

    const [screenshots, setScreenshots] = useState<ScreenshotItem[]>([]);
    const [videos, setVideos] = useState<VideoItem[]>([]);
    const [recolouredImages, setRecolouredImages] = useState<
        RecolouredImageItem[]
    >([]);
    const [vbTitle, setVbTitle] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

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
                    } catch (e) {
                        console.error("Failed to load vision board:", e);
                    }
                }
                setRecolouredImages(rc);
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

        if (scene?.thumbnailPath) {
            items.push({
                id: "ar-preview",
                type: "ar-preview",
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
                createdAt: scene.createdAt,
                title: vbTitle,
            });
        }

        return items.sort(
            (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
        );
    }, [screenshots, videos, recolouredImages, scene, vbTitle]);

    const getItemIcon = (
        type: GalleryItem["type"],
    ): keyof typeof Ionicons.glyphMap => {
        switch (type) {
            case "screenshot":
                return "image-outline";
            case "video":
                return "videocam-outline";
            case "ar-preview":
                return "scan-outline";
            case "recoloured":
                return "color-palette-outline";
            case "visionboard":
                return "grid-outline";
            default:
                return "image-outline";
        }
    };

    const gridItems = allItems.map((item) => ({
        id: item.id,
        type: item.type,
        title: item.title,
        imageUrl: item.url,
        icon: getItemIcon(item.type) as keyof typeof Ionicons.glyphMap,
    }));

    const handleItemPress = (index: number) => {
        router.push(`/gallery/scene/${id}/preview?index=${index}`);
    };

    return (
        <ScrollView className="flex-1 bg-white">
            <Pressable
                onPress={() => router.back()}
                className="p-4"
                hitSlop={12}
            >
                <HStack className="items-center gap-2">
                    <Ionicons name="arrow-back-outline" size={24} />
                    <Text>Back</Text>
                </HStack>
            </Pressable>

            <Box className="px-4 pb-4">
                <Heading className="text-2xl font-bold mb-2">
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
                        className="gap-2"
                        _extra={{ className: "grid-cols-3" }}
                    >
                        {gridItems.map((item, index) => (
                            <GridItem
                                key={`${item.type}-${item.id}`}
                                _extra={{ className: "col-span-1" }}
                            >
                                <Pressable
                                    onPress={() => handleItemPress(index)}
                                    className="aspect-square"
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
                                                <Ionicons
                                                    name={item.icon}
                                                    size={32}
                                                    color="#6b7280"
                                                />
                                            </Box>
                                        )}
                                        <Box className="absolute bottom-0 left-0 right-0 bg-black/50 p-1">
                                            <Text className="text-white text-xs text-center">
                                                {item.title}
                                            </Text>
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
