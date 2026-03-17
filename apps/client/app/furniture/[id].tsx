import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Alert, View } from "react-native";

import PrimaryButton from "@/components/common/button/PrimaryButton";
import { WishlistButton } from "@/components/common/button/WishlistButton";
import { FurnitureModel } from "@/components/ar/atTypes";
import FurnitureDetailLayout from "@/components/furnitureDetail/FurnitureDetailLayout";
import { useAuthStore } from "@/store/authStore";
import { useARFurnitureStore } from "@/store/arStore";
import { useFurnitureStore } from "@/store/furnitureStore";
import { fetchFurnitureList } from "@/utils/furnitureApi";
import { useFurnitureWishlist } from "@/hooks/wishlist/useFurnitureWishlist";
import { getArModelTypes } from "@/components/ar/arModelTypes";

export default function FurnitureDetailScreen() {
    const router = useRouter();
    const item = useFurnitureStore((state) => state.selectedItem);
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);
    const token = useAuthStore((state) => state.token);
    const { isInWishList, toggle: toggleWishlist } = useFurnitureWishlist(
        item?.sku.id ?? "",
    );
    const addFurniture = useARFurnitureStore((state) => state.addFurniture);
    const removeFurniture = useARFurnitureStore(
        (state) => state.removeFurniture,
    );
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const setFurnitureSheetOpen = useARFurnitureStore(
        (state) => state.setFurnitureSheetOpen,
    );

    const isInAR = placedItems.some((p) => p.skuId === item?.sku.id);

    // Same query key as furnitureListBottomSheet — returns from cache, no extra request.
    const { data: allItems } = useQuery({
        queryKey: ["furniture"],
        queryFn: () => fetchFurnitureList(token!),
        enabled: !!token,
    });

    if (!item) {
        router.back();
        return null;
    }

    function handleTryInRoom() {
        if (!item?.object_3d?.path) {
            Alert.alert(
                "3D Model Not Available",
                "Sorry, this item cannot be viewed in AR.",
            );
            return;
        }

        if (isInAR) {
            removeFurniture(item.sku.id);
            return;
        }

        const modelInfo: FurnitureModel = {
            modelId: item.object_3d.id,
            modelType: getArModelTypes(item.object_3d.path),
            skuId: item.sku.id,
            scale: item.object_3d.scale,
            path: item.object_3d.path,
            position: [0, 0, 0],
            rotation: [0, 0, 0],
        };

        addFurniture(modelInfo);
        setFurnitureSheetOpen(false);
        router.back();
    }

    return (
        <FurnitureDetailLayout
            item={item}
            allItems={allItems}
            onVariantSelect={setSelectedItem}
            actions={
                <View className="flex-row gap-3">
                    <PrimaryButton onPress={handleTryInRoom} className="flex-1">
                        {isInAR ? "Remove from AR" : "Try in your room"}
                    </PrimaryButton>
                    <WishlistButton
                        isInWishList={isInWishList}
                        onPress={toggleWishlist}
                    />
                </View>
            }
        />
    );
}
