import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ThumbnailGrid from "@/components/grid/ThumbnailGrid";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { HStack } from "@/components/ui/hstack";
import { useScenes } from "@/hooks/useScenes";
import { useSceneStore } from "@/store/sceneStore";
import { useAuthStore } from "@/store/authStore";
import { useToastStore } from "@/store/toastStore";
import { deleteScene } from "@/utils/galleryApi";
import { ThumbnailCardProps } from "@/components/common/cards/ThumbnailCard";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import BackButton from "@/components/common/button/BackButton";

const GalleryScene = () => {
    const router = useRouter();
    const { top } = useSafeAreaInsets();
    const scrollRef = useRef<ScrollView>(null);

    useFocusEffect(
        useCallback(() => {
            scrollRef.current?.scrollTo({ y: 0, animated: false });
        }, []),
    );
    const { scenes, isLoading, isSyncing, isOffline, error, refresh } =
        useScenes();
    const removeScene = useSceneStore((state) => state.removeScene);
    const token = useAuthStore((state) => state.token);
    const showToast = useToastStore((state) => state.show);
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [selectedSceneIndex, setSelectedSceneIndex] = useState<number | null>(
        null,
    );

    const gridItems: ThumbnailCardProps[] = useMemo(() => {
        return scenes.map((scene) => ({
            title: scene.title,
            imageUrl: scene.thumbnailUrl,
        }));
    }, [scenes]);

    const handleScenePress = (index: number) => {
        const scene = scenes[index];
        router.push(`/gallery/scene/${scene.id}`);
    };

    const handleSceneLongPress = (index: number) => {
        setSelectedSceneIndex(index);
        setShowConfirmationModal(true);
    };

    const handleDeleteConfirm = async () => {
        if (selectedSceneIndex === null || !token) return;

        const scene = scenes[selectedSceneIndex];

        try {
            await deleteScene(token, scene.id);
            removeScene(scene.id);
            showToast("Scene deleted successfully", "success");
        } catch (e) {
            console.error("Failed to delete scene:", e);
            showToast("Failed to delete scene", "warning");
        } finally {
            setShowConfirmationModal(false);
            setSelectedSceneIndex(null);
        }
    };

    return (
        <ScrollView
            ref={scrollRef}
            className="flex-1"
            refreshControl={
                <RefreshControl
                    refreshing={isSyncing}
                    onRefresh={refresh}
                    tintColor="#000"
                />
            }
        >
            <BackButton />
            <Box className="py-4 px-8" style={{ paddingTop: top + 72 }}>
                <Heading className="text-reano-h1">Scenes</Heading>
                <Text className="text-reano-body-secondary-regular font-reano-medium mb-6">
                    Your saved AR spaces, images, and videos.
                </Text>

                {isOffline && (
                    <Box className="bg-yellow-100 p-3 rounded-md mb-4">
                        <Text className="text-yellow-800 text-sm">
                            You&apos;re offline. Showing cached scenes.
                        </Text>
                    </Box>
                )}

                {error && (
                    <Box className="bg-red-100 p-3 rounded-md mb-4">
                        <Text className="text-red-800 text-sm">{error}</Text>
                    </Box>
                )}

                {isLoading ? (
                    <HStack className="justify-center py-8">
                        <ActivityIndicator size="large" />
                    </HStack>
                ) : scenes.length === 0 ? (
                    <Box className="py-12 items-center">
                        <Text className="text-gray-500 text-center">
                            No scenes yet. Create your first AR scene!
                        </Text>
                    </Box>
                ) : (
                    <>
                        <ThumbnailGrid
                            items={gridItems}
                            columns={2}
                            onItemPress={handleScenePress}
                            onItemLongPress={handleSceneLongPress}
                        />
                    </>
                )}
            </Box>
            <ConfirmationModal
                showModal={showConfirmationModal}
                setShowModal={setShowConfirmationModal}
                title="Delete Scene"
                text={
                    selectedSceneIndex !== null
                        ? `Are you sure you want to delete "${scenes[selectedSceneIndex]?.title}"? This will also delete all screenshots and videos in this scene.`
                        : "Are you sure you want to delete this scene?"
                }
                confirmLabel="Delete"
                cancelLabel="Cancel"
                onConfirm={handleDeleteConfirm}
                onCancel={() => setSelectedSceneIndex(null)}
                variant="delete"
            />
        </ScrollView>
    );
};

export default GalleryScene;
