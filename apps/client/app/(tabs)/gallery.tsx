import { useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Pressable } from "react-native";
import { Box } from "@/components/ui/box";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import ThumbnailHorizontalScroll from "@/components/horizontal-scroll/ThumbnailHorizontalScroll";
import { useScenes } from "@/hooks/useScenes";
import { ThumbnailCardProps } from "@/components/common/cards/ThumbnailCard";

const sampleItems = [
    { title: "Sample 1" },
    { title: "Sample 2" },
    { title: "Sample 3" },
    { title: "Sample 4" },
];

export default function Gallery() {
    const { scenes, isLoading } = useScenes();

    const sceneItems: ThumbnailCardProps[] = useMemo(() => {
        return scenes.slice(0, 5).map((scene) => ({
            title: scene.title,
            imageUrl: scene.thumbnailUrl,
        }));
    }, [scenes]);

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
                {isLoading ? null : scenes.length === 0 ? (
                    <Text className="text-gray-500 py-4">No scenes yet</Text>
                ) : (
                    <ThumbnailHorizontalScroll items={sceneItems} />
                )}
            </Box>
            <Box>
                <Link href="/gallery/recolour" asChild>
                    <Pressable className="flex-row items-center gap-1">
                        <Heading size="xl">Recolored Images</Heading>
                        <Ionicons name="chevron-forward" size={20} />
                    </Pressable>
                </Link>
                <ThumbnailHorizontalScroll items={sampleItems} />
            </Box>
            <Box>
                <Pressable className="flex-row items-center gap-1">
                    <Heading size="xl">Favorites</Heading>
                    <Ionicons name="chevron-forward" size={20} />
                </Pressable>
                <ThumbnailHorizontalScroll items={sampleItems} />
            </Box>
        </SafeAreaView>
    );
}
