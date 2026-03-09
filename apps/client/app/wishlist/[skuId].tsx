import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { Linking } from "react-native";

import PrimaryButton from "@/components/common/button/PrimaryButton";
import FurnitureDetailLayout from "@/components/furnitureDetail/FurnitureDetailLayout";
import { useAuthStore } from "@/store/authStore";
import { fetchFurnitureList } from "@/utils/furnitureApi";

export default function WishlistFurnitureDetailScreen() {
    const router = useRouter();
    const { skuId } = useLocalSearchParams<{ skuId: string }>();
    const token = useAuthStore((state) => state.token);

    // Same query key as furnitureListBottomSheet — returns from cache, no extra request.
    const { data: allItems } = useQuery({
        queryKey: ["furniture"],
        queryFn: () => fetchFurnitureList(token!),
        enabled: !!token,
    });

    const item = useMemo(
        () => allItems?.find((i) => i.sku.id === skuId) ?? null,
        [allItems, skuId],
    );

    // While furniture list is loading, render nothing
    if (!item && allItems === undefined) return null;

    // Item not found after data loaded — go back
    if (!item) {
        router.back();
        return null;
    }

    const retailerName = item.retailer?.name ?? null;
    const retailerUrl = item.sku.retailerPageUrl ?? null;

    return (
        <FurnitureDetailLayout
            item={item}
            actions={
                <PrimaryButton
                    onPress={() =>
                        retailerUrl ? Linking.openURL(retailerUrl) : undefined
                    }
                >
                    {retailerName ? `Buy at ${retailerName}` : "Buy Now"}
                </PrimaryButton>
            }
        />
    );
}
