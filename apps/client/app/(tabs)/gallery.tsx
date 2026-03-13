import { useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Pressable } from "react-native";
import { Box } from "@/components/ui/box";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { useRouter } from "expo-router";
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
                    (item.record.area
                        ? item.record.area.charAt(0).toUpperCase() +
                          item.record.area.slice(1) +
                          ": "
                        : "") +
                    (item.record.pantoneName ??
                        item.record.hexCode ??
                        "Recoloured"),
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
                    (item.record.area
                        ? item.record.area.charAt(0).toUpperCase() +
                          item.record.area.slice(1) +
                          ": "
                        : "") +
                    (item.record.pantoneName ??
                        item.record.hexCode ??
                        "Recoloured"),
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
        <SafeAreaView className="flex-1 py-4 px-8 gap-4 bg-white">
            <Heading
                className="text-reano-h1"
                style={{ fontFamily: "RethinkSans_700Bold" }}
            >
                Gallery
            </Heading>
            <Box>
                <Pressable onPress={() => router.push("/gallery/scene")}>
                    {({ pressed }) => (
                        <Box
                            className="flex-row items-center pb-3"
                            style={{ opacity: pressed ? 0.5 : 1 }}
                        >
                            <Heading
                                className="text-reano-h2"
                                style={{ fontFamily: "RethinkSans_700Bold" }}
                            >
                                Scenes
                            </Heading>
                            <ReanoIcon name="right" size={20} />
                        </Box>
                    )}
                </Pressable>
                {scenesLoading ? null : scenes.length === 0 ? (
                    <Text
                        className="text-gray-500 py-4"
                        style={{ fontFamily: "RethinkSans_400Regular" }}
                    >
                        No scenes yet
                    </Text>
                ) : (
                    <ThumbnailHorizontalScroll
                        items={sceneItems}
                        style={{ marginRight: -32 }}
                    />
                )}
            </Box>
            <Box>
                <Pressable onPress={() => router.push("/gallery/recolour")}>
                    {({ pressed }) => (
                        <Box
                            className="flex-row items-center pb-3"
                            style={{ opacity: pressed ? 0.5 : 1 }}
                        >
                            <Heading
                                className="text-reano-h2"
                                style={{ fontFamily: "RethinkSans_700Bold" }}
                            >
                                Recoloured Images
                            </Heading>
                            <ReanoIcon name="right" size={20} />
                        </Box>
                    )}
                </Pressable>
                {recolouredLoading ? null : recolouredImages.length === 0 ? (
                    <Text
                        className="text-gray-500 py-4"
                        style={{ fontFamily: "RethinkSans_400Regular" }}
                    >
                        No recoloured images yet
                    </Text>
                ) : (
                    <ThumbnailHorizontalScroll
                        items={recolouredItems}
                        style={{ marginRight: -32 }}
                    />
                )}
            </Box>
            <Box>
                <Pressable onPress={() => router.push("/gallery/favorites")}>
                    {({ pressed }) => (
                        <Box
                            className="flex-row items-center pb-3"
                            style={{ opacity: pressed ? 0.5 : 1 }}
                        >
                            <Heading
                                className="text-reano-h2"
                                style={{ fontFamily: "RethinkSans_700Bold" }}
                            >
                                Favourites
                            </Heading>
                            <ReanoIcon name="right" size={20} />
                        </Box>
                    )}
                </Pressable>
                {favoriteItems.length === 0 ? (
                    <Text
                        className="text-gray-500 py-4"
                        style={{ fontFamily: "RethinkSans_400Regular" }}
                    >
                        No favorites yet
                    </Text>
                ) : (
                    <ThumbnailHorizontalScroll
                        items={favoriteItems}
                        style={{ marginRight: -32 }}
                    />
                )}
            </Box>
        </SafeAreaView>
    );
}
