import BackButton from "@/components/common/button/BackButton";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import PreviewLayout from "@/components/preview/PreviewLayout";
import { Text } from "@/components/ui/text";
import { useGenerateMasks } from "@/hooks/recolouring/useGenerateMasks";
import { useRecolouredImages } from "@/hooks/recolouring/useRecolouredImages";
import { useSuggestColors } from "@/hooks/recolouring/useSuggestColors";
import { useAuthStore } from "@/store/authStore";
import { useFavoriteStore } from "@/store/favoriteStore";
import { useToastStore } from "@/store/toastStore";
import createClient from "@/utils/honoClient";
import {
    StoredRecolouredImage,
    useRecolouredImageStore,
} from "@/store/recolouredImageStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import { formatDateTime } from "@/utils/dateUtils";
import { deleteRecolouredImage } from "@/utils/galleryApi";
import { invalidateRecolouredImageCache } from "@/utils/recolouredImageCache";
import * as FileSystem from "expo-file-system/legacy";
import { Image as ExpoImage } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Linking,
    Pressable,
    Share,
    View,
} from "react-native";

const RecolourImagePreview = () => {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const token = useAuthStore((state) => state.token);
    const { recolouredImages, isLoading } = useRecolouredImages();

    const reset = useRecolouringStore((state) => state.reset);
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setImageMimeType = useRecolouringStore(
        (state) => state.setImageMimeType,
    );

    const removeImage = useRecolouredImageStore((state) => state.removeImage);
    const showToast = useToastStore((state) => state.show);

    const recolouredImageIds = useFavoriteStore((s) => s.recolouredImageIds);
    const addFavoriteToStore = useFavoriteStore((s) => s.addFavorite);
    const removeFavoriteFromStore = useFavoriteStore((s) => s.removeFavorite);

    const { generateMasks } = useGenerateMasks();
    const { suggestColors } = useSuggestColors();

    const [isOpeningRecolour, setIsOpeningRecolour] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showRecolourModal, setShowRecolourModal] = useState(false);

    useEffect(() => {
        recolouredImages.forEach(({ url }) => {
            if (url) ExpoImage.prefetch(url);
        });
    }, [recolouredImages]);

    const initialIndex = useMemo(() => {
        const idx = recolouredImages.findIndex(
            ({ record }) => record.id === id,
        );
        return idx >= 0 ? idx : 0;
    }, [recolouredImages, id]);

    const [currentIndex, setCurrentIndex] = useState<number | null>(null);

    // Use initialIndex until the user swipes
    const resolvedIndex = currentIndex ?? initialIndex;
    const currentItem = recolouredImages[resolvedIndex];

    const getTitle = (item: StoredRecolouredImage | undefined) => {
        if (!item) return "";
        const { record } = item;
        const parts = [
            record.area
                ? record.area.charAt(0).toUpperCase() + record.area.slice(1)
                : "",
            record.hexCode,
        ].filter(Boolean);
        return parts.join(" ") || "Recoloured";
    };

    const handleDelete = () => {
        if (!currentItem || !token) return;
        setShowDeleteModal(true);
    };

    const handleConfirmDelete = async () => {
        if (!currentItem || !token) return;
        try {
            await deleteRecolouredImage(token, currentItem.record.id);
            removeImage(currentItem.record.id);
            invalidateRecolouredImageCache(currentItem.record.id).catch(
                () => {},
            );
            showToast("Successfully deleted image.", "success");

            const remaining = recolouredImages.filter(
                ({ record }) => record.id !== currentItem.record.id,
            );

            if (remaining.length === 0) {
                router.back();
            } else if (resolvedIndex >= remaining.length) {
                setCurrentIndex(remaining.length - 1);
            }
        } catch (e) {
            console.error("Failed to delete:", e);
            showToast("There was an issue deleting the image.", "warning");
        }
    };

    const isFavorite = currentItem
        ? recolouredImageIds.has(currentItem.record.id)
        : false;

    const handleFavorite = async () => {
        if (!currentItem || !token) return;
        const itemId = currentItem.record.id;
        // Optimistic update
        if (isFavorite) {
            removeFavoriteFromStore("recoloured-image", itemId);
        } else {
            addFavoriteToStore("recoloured-image", itemId);
        }
        try {
            const client = createClient(token);
            if (isFavorite) {
                await client.api.gallery.favorites[":type"][":id"].$delete({
                    param: { type: "recoloured-image", id: itemId },
                });
            } else {
                await client.api.gallery.favorites[":type"][":id"].$post({
                    param: { type: "recoloured-image", id: itemId },
                });
            }
        } catch {
            // Rollback on failure
            if (isFavorite) {
                addFavoriteToStore("recoloured-image", itemId);
            } else {
                removeFavoriteFromStore("recoloured-image", itemId);
            }
        }
    };

    const handleSave = async () => {
        if (!currentItem?.url) return;
        try {
            await Share.share({ url: currentItem.url });
        } catch (e) {
            console.error("Failed to share:", e);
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

    const handlePrevious = () => {
        if (resolvedIndex > 0) setCurrentIndex(resolvedIndex - 1);
    };

    const handleNext = () => {
        if (resolvedIndex < recolouredImages.length - 1)
            setCurrentIndex(resolvedIndex + 1);
    };

    const swUrl = (() => {
        const name = currentItem?.record.pantoneName?.replace("~", "");
        if (!name) return null;
        return `https://www.sherwin-williams.com/SearchDisplay?searchTerm=${encodeURIComponent(name)}&categoryId=&storeId=10151&catalogId=11051&langId=-1&sType=SimpleSearch&resultCatEntryType=2&showResultsPage=true&searchSource=Q&pageView=list&beginIndex=0&searchType=1000&pageSize=15&globalSearch=true`;
    })();

    const paintBadge = currentItem?.record.pantoneName ? (
        <Pressable
            onPress={() => swUrl && Linking.openURL(swUrl)}
            className="absolute bottom-4 left-6 flex-row items-center rounded-lg bg-reano-neutral-0/90 pl-3 pr-4 gap-4"
            style={{ minWidth: 184, height: 64 }}
        >
            <View
                className="rounded-full border-2 border-reano-neutral-70 w-[50px] h-[50px]"
                style={{
                    backgroundColor: currentItem.record.hexCode ?? "#ffffff",
                }}
            />
            <View className="justify-center">
                <Text
                    className="text-reano-body-secondary-regular color-reano-neutral-100"
                    style={{ fontFamily: "RethinkSans_500Medium" }}
                >
                    Sherwin-Williams
                </Text>
                {currentItem.record.pantoneCode && (
                    <Text
                        className="text-reano-body-secondary-regular color-reano-neutral-100"
                        style={{ fontFamily: "RethinkSans_500Medium" }}
                    >
                        {currentItem.record.pantoneCode}
                    </Text>
                )}
                <Text
                    className="text-reano-body-secondary-regular color-reano-neutral-100"
                    style={{ fontFamily: "RethinkSans_500Medium" }}
                >
                    {currentItem.record.pantoneName}
                </Text>
            </View>
        </Pressable>
    ) : null;

    if (isLoading) {
        return <PreviewLayout title="Loading..." />;
    }

    if (!currentItem) {
        return <PreviewLayout title="No Images" />;
    }

    return (
        <View style={{ flex: 1 }}>
            <BackButton />
            <PreviewLayout
                title={getTitle(currentItem)}
                subtitle={formatDateTime(currentItem.record.createdAt)}
                imageUrl={currentItem.url}
                imageOverlay={paintBadge}
                leftAction={{
                    reanoIcon: "delete",
                    reanoIconPressed: "delete-active",
                    onPress: handleDelete,
                    label: "Delete",
                }}
                centerActions={[
                    {
                        reanoIcon: "download",
                        reanoIconPressed: "download-active",
                        onPress: handleSave,
                        label: "Download",
                    },
                    {
                        reanoIcon: isFavorite ? "heart-active" : "heart",
                        onPress: handleFavorite,
                        label: "Like",
                    },
                ]}
                centerActionsEnclosed
                rightAction={{
                    reanoIcon: "recolour",
                    reanoIconPressed: "recolour-active",
                    onPress: handleOpenInRecolouring,
                    disabled: isOpeningRecolour,
                    label: "Recolour",
                }}
                onSwipeLeft={handleNext}
                onSwipeRight={handlePrevious}
            />
            <ConfirmationModal
                variant="delete"
                showModal={showDeleteModal}
                setShowModal={setShowDeleteModal}
                title="Delete Image"
                text="Are you sure you want to delete this recoloured image?"
                confirmLabel="Delete"
                onConfirm={handleConfirmDelete}
            />
            <ConfirmationModal
                showModal={showRecolourModal}
                setShowModal={setShowRecolourModal}
                title="Open in Recolour Mode?"
                text={"Preview different paint looks\ndirectly on the room"}
                confirmLabel="Confirm"
                onConfirm={handleConfirmRecolour}
            />
            {isOpeningRecolour && (
                <View className="absolute inset-0 bg-black/50 items-center justify-center">
                    <ActivityIndicator size="large" color="#fff" />
                </View>
            )}
        </View>
    );
};

export default RecolourImagePreview;
