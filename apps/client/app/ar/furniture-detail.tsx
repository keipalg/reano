import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { OutlinedIconButton } from "@/components/common/button/OutlinedIconButton";
import FurnitureDetailLayout from "@/components/furnitureDetail/FurnitureDetailLayout";
import { useAuthStore } from "@/store/authStore";
import { useFurnitureStore } from "@/store/furnitureStore";
import { fetchFurnitureList } from "@/utils/furnitureApi";
import { useFurnitureWishlist } from "@/hooks/wishlist/useFurnitureWishlist";

export default function ARFurnitureDetailScreen() {
    const router = useRouter();
    const item = useFurnitureStore((state) => state.selectedItem);
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);
    const token = useAuthStore((state) => state.token);
    const { isInWishList, toggle: toggleWishlist } = useFurnitureWishlist(
        item?.sku.id ?? "",
    );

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

    return (
        <FurnitureDetailLayout
            item={item}
            allItems={allItems}
            onVariantSelect={setSelectedItem}
            actions={
                <OutlinedIconButton
                    icon={isInWishList ? "check" : "add-list"}
                    label={
                        isInWishList ? "Added to Wish List" : "Add to Wish List"
                    }
                    onPress={toggleWishlist}
                    variant="primary"
                />
            }
        />
    );
}
