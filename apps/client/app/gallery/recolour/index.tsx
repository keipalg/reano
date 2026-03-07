import BackButton from "@/components/common/button/BackButton";
import { ThumbnailCardProps } from "@/components/common/cards/ThumbnailCard";
import ThumbnailGrid from "@/components/grid/ThumbnailGrid";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { useRecolouredImages } from "@/hooks/recolouring/useRecolouredImages";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function GalleryRecolor() {
    const { top } = useSafeAreaInsets();
    const router = useRouter();
    const { recolouredImages, isLoading, error, refetch } =
        useRecolouredImages();
    const [manualRefreshing, setManualRefreshing] = useState(false);

    const handleRefresh = async () => {
        setManualRefreshing(true);
        await refetch();
        setManualRefreshing(false);
    };

    const gridItems: ThumbnailCardProps[] = useMemo(() => {
        return recolouredImages.map(({ record, thumbnailUrl }) => ({
            imageUrl: thumbnailUrl,
            // TODO: use scene title as label once the service returns it
            // (records may have a sceneId linking to an AR scene with a title).
            // Sample code for later
            // title: record.sceneTitle || record.area
            title:
                // upper case the first letter
                [
                    record.area
                        ? record.area.charAt(0).toUpperCase() +
                          record.area.slice(1)
                        : "",
                    record.hexCode,
                ]
                    .filter(Boolean)
                    .join(" ") || "Recoloured",
        }));
    }, [recolouredImages]);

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
                        Recoloured Images
                    </Heading>
                    {error && (
                        <Box className="bg-red-100 p-3 rounded-md mb-4">
                            <Text className="text-red-800 text-sm">
                                {error}
                            </Text>
                        </Box>
                    )}

                    {isLoading ? (
                        <HStack className="justify-center py-8">
                            <ActivityIndicator size="large" />
                        </HStack>
                    ) : recolouredImages.length === 0 ? (
                        <Box className="py-12 items-center">
                            <Text className="text-gray-500 text-center">
                                No recoloured images yet. Start by recolouring a
                                room!
                            </Text>
                        </Box>
                    ) : (
                        <ThumbnailGrid
                            items={gridItems}
                            columns={3}
                            onItemPress={(index) => {
                                const item = recolouredImages[index];
                                if (item) {
                                    router.push(
                                        `/gallery/recolour/${item.record.id}`,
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
