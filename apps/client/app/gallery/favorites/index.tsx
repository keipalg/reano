import BackButton from "@/components/common/button/BackButton";
import { ThumbnailCardProps } from "@/components/common/cards/ThumbnailCard";
import ThumbnailGrid from "@/components/grid/ThumbnailGrid";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { useAllScreenshots } from "@/hooks/useAllScreenshots";
import { useFavorites } from "@/hooks/useFavorites";
import { useRecolouredImages } from "@/hooks/recolouring/useRecolouredImages";
import { useFavoriteStore } from "@/store/favoriteStore";
import { useScreenshotStore } from "@/store/screenshotStore";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type FavoriteEntry = ThumbnailCardProps & {
    type: "recoloured" | "screenshot";
    id: string;
    sceneId?: string | null;
};

export default function GalleryFavorites() {
    const { top } = useSafeAreaInsets();
    const router = useRouter();
    const {
        recolouredImages,
        isLoading: recolouredLoading,
        refetch: refetchImages,
    } = useRecolouredImages();
    const { refetch: refetchFavorites } = useFavorites();
    const { refetch: refetchScreenshots } = useAllScreenshots();
    const recolouredImageIds = useFavoriteStore((s) => s.recolouredImageIds);
    const screenshotIds = useFavoriteStore((s) => s.screenshotIds);
    const screenshots = useScreenshotStore((s) => s.screenshots);
    const [manualRefreshing, setManualRefreshing] = useState(false);

    const handleRefresh = async () => {
        setManualRefreshing(true);
        await Promise.all([
            refetchImages(),
            refetchFavorites(),
            refetchScreenshots(),
        ]);
        setManualRefreshing(false);
    };

    const favoriteEntries: FavoriteEntry[] = useMemo(() => {
        const recoloured = recolouredImages
            .filter((item) => recolouredImageIds.has(item.record.id))
            .map((item) => ({
                type: "recoloured" as const,
                id: item.record.id,
                imageUrl: item.thumbnailUrl,
                title:
                    [
                        item.record.area
                            ? item.record.area.charAt(0).toUpperCase() +
                              item.record.area.slice(1)
                            : "",
                        item.record.hexCode,
                    ]
                        .filter(Boolean)
                        .join(" ") || "Recoloured",
            }));

        const screenshotFavorites = screenshots
            .filter((ss) => screenshotIds.has(ss.id))
            .map((ss) => ({
                type: "screenshot" as const,
                id: ss.id,
                sceneId: ss.sceneId,
                imageUrl: ss.url,
                title: ss.sceneTitle ?? "Screenshot",
            }));

        return [...recoloured, ...screenshotFavorites];
    }, [recolouredImages, recolouredImageIds, screenshots, screenshotIds]);

    const gridItems: ThumbnailCardProps[] = useMemo(
        () =>
            favoriteEntries.map(({ imageUrl, title }) => ({ imageUrl, title })),
        [favoriteEntries],
    );

    const isLoading = recolouredLoading;

    // top (safe area) + 16 (button offset) + 40 (button height) + 16 (gap)
    const contentTop = top + 72;

    return (
        <View className="flex-1 bg-white">
            <BackButton />
            <ScrollView
                className="flex-1"
                refreshControl={
                    <RefreshControl
                        refreshing={manualRefreshing}
                        onRefresh={handleRefresh}
                        tintColor="#000"
                    />
                }
            >
                <Box className="p-4" style={{ paddingTop: contentTop }}>
                    <Heading className="text-2xl font-bold mb-2">
                        Favorites
                    </Heading>
                    {isLoading ? (
                        <HStack className="justify-center py-8">
                            <ActivityIndicator size="large" />
                        </HStack>
                    ) : favoriteEntries.length === 0 ? (
                        <Box className="py-12 items-center">
                            <Text className="text-gray-500 text-center">
                                No favorites yet. Like a recoloured image to
                                save it here!
                            </Text>
                        </Box>
                    ) : (
                        <ThumbnailGrid
                            items={gridItems}
                            columns={3}
                            onItemPress={(index) => {
                                const entry = favoriteEntries[index];
                                if (!entry) return;
                                if (entry.type === "recoloured") {
                                    router.push(
                                        `/gallery/recolour/${entry.id}`,
                                    );
                                } else {
                                    router.push(
                                        `/gallery/scene/${entry.sceneId}/preview`,
                                    );
                                }
                            }}
                        />
                    )}
                </Box>
            </ScrollView>
        </View>
    );
}
