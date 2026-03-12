import { useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Pressable } from "react-native";
import { Box } from "@/components/ui/box";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link, useRouter } from "expo-router";
import ThumbnailHorizontalScroll from "@/components/horizontal-scroll/ThumbnailHorizontalScroll";
import { useScenes } from "@/hooks/useScenes";
import { useRecolouredImages } from "@/hooks/recolouring/useRecolouredImages";
import { useFavorites } from "@/hooks/useFavorites";
import { useAllScreenshots } from "@/hooks/useAllScreenshots";
import { useFavoriteStore } from "@/store/favoriteStore";
import { useScreenshotStore } from "@/store/screenshotStore";
import { ThumbnailCardProps } from "@/components/common/cards/ThumbnailCard";

export default function Gallery() {
    const router = useRouter();
    const { scenes, isLoading: scenesLoading } = useScenes();
    const { recolouredImages, isLoading: recolouredLoading } =
        useRecolouredImages();
    useFavorites();
    useAllScreenshots();

    const recolouredImageIds = useFavoriteStore((s) => s.recolouredImageIds);
    const screenshotIds = useFavoriteStore((s) => s.screenshotIds);
    const screenshots = useScreenshotStore((s) => s.screenshots);

    const sceneItems: ThumbnailCardProps[] = useMemo(
        () =>
            scenes.slice(0, 5).map((scene) => ({
                title: scene.title,
                imageUrl: scene.thumbnailUrl,
                onPress: () => router.push(`/gallery/scene/${scene.id}`),
            })),
        [scenes, router],
    );

    const recolouredItems: ThumbnailCardProps[] = useMemo(
        () =>
            recolouredImages.slice(0, 5).map((item) => ({
                title:
                    item.record.pantoneName ??
                    item.record.hexCode ??
                    "Recoloured",
                imageUrl: item.thumbnailUrl,
                onPress: () =>
                    router.push(`/gallery/recolour/${item.record.id}`),
            })),
        [recolouredImages, router],
    );

    const favoriteItems: ThumbnailCardProps[] = useMemo(() => {
        const recolouredFavorites = recolouredImages
            .filter((item) => recolouredImageIds.has(item.record.id))
            .map((item) => ({
                title:
                    item.record.pantoneName ??
                    item.record.hexCode ??
                    "Recoloured",
                imageUrl: item.thumbnailUrl,
                onPress: () =>
                    router.push(`/gallery/recolour/${item.record.id}`),
            }));
        const screenshotFavorites = screenshots
            .filter((ss) => screenshotIds.has(ss.id))
            .map((ss) => ({
                title: ss.sceneTitle ?? "Screenshot",
                imageUrl: ss.url,
                onPress: () =>
                    ss.sceneId
                        ? router.push(`/gallery/scene/${ss.sceneId}/preview`)
                        : undefined,
            }));
        return [...recolouredFavorites, ...screenshotFavorites].slice(0, 5);
    }, [
        recolouredImages,
        recolouredImageIds,
        screenshots,
        screenshotIds,
        router,
    ]);

    return (
        <SafeAreaView className="p-4 gap-4">
            <Heading size="2xl">Gallery</Heading>
            <Box>
                <Link href="/gallery/scene" asChild>
                    <Pressable className="flex-row items-center gap-1">
                        <Heading size="xl">Scenes</Heading>
                        <Ionicons name="chevron-forward" size={20} />
                    </Pressable>
                </Link>
                {scenesLoading ? null : scenes.length === 0 ? (
                    <Text className="text-gray-500 py-4">No scenes yet</Text>
                ) : (
                    <ThumbnailHorizontalScroll items={sceneItems} />
                )}
            </Box>
            <Box>
                <Link href="/gallery/recolour" asChild>
                    <Pressable className="flex-row items-center gap-1">
                        <Heading size="xl">Recoloured Images</Heading>
                        <Ionicons name="chevron-forward" size={20} />
                    </Pressable>
                </Link>
                {recolouredLoading ? null : recolouredImages.length === 0 ? (
                    <Text className="text-gray-500 py-4">
                        No recoloured images yet
                    </Text>
                ) : (
                    <ThumbnailHorizontalScroll items={recolouredItems} />
                )}
            </Box>
            <Box>
                <Link href="/gallery/favorites" asChild>
                    <Pressable className="flex-row items-center gap-1">
                        <Heading size="xl">Favourites</Heading>
                        <Ionicons name="chevron-forward" size={20} />
                    </Pressable>
                </Link>
                {favoriteItems.length === 0 ? (
                    <Text className="text-gray-500 py-4">No favorites yet</Text>
                ) : (
                    <ThumbnailHorizontalScroll items={favoriteItems} />
                )}
            </Box>
        </SafeAreaView>
    );
}
