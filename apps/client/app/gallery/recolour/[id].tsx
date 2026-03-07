import BackButton from "@/components/common/button/BackButton";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import PreviewLayout from "@/components/preview/PreviewLayout";
import { useGenerateMasks } from "@/hooks/recolouring/useGenerateMasks";
import { useRecolouredImages } from "@/hooks/recolouring/useRecolouredImages";
import { useSuggestColors } from "@/hooks/recolouring/useSuggestColors";
import { useAuthStore } from "@/store/authStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import { deleteRecolouredImage } from "@/utils/galleryApi";
import { formatDateTime } from "@/utils/dateUtils";
import { useRecolouredImageStore } from "@/store/recolouredImageStore";
import { invalidateRecolouredImageCache } from "@/utils/recolouredImageCache";
import * as FileSystem from "expo-file-system/legacy";
import { Image as ExpoImage } from "expo-image";
import { StoredRecolouredImage } from "@/store/recolouredImageStore";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Share, View } from "react-native";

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
        const idx = recolouredImages.findIndex(({ record }) => record.id === id);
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
            invalidateRecolouredImageCache(currentItem.record.id).catch(() => {});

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
        }
    };

    const handleFavorite = () => {
        // TODO: Implement favorite functionality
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
                leftAction={{
                    reanoIcon: "delete",
                    onPress: handleDelete,
                    circled: true,
                    label: "Delete",
                }}
                centerActions={[
                    {
                        reanoIcon: "download",
                        onPress: handleSave,
                        label: "Download",
                    },
                    {
                        reanoIcon: "heart",
                        onPress: handleFavorite,
                        label: "Like",
                    },
                ]}
                centerActionsEnclosed
                rightAction={{
                    reanoIcon: "recolour",
                    onPress: handleOpenInRecolouring,
                    disabled: isOpeningRecolour,
                    circled: true,
                    label: "Recolour",
                }}
                onSwipeLeft={handleNext}
                onSwipeRight={handlePrevious}
            />
            <ConfirmationModal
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
                text="Preview different paint looks directly on the room"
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
