import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import IconButton from "@/components/common/button/IconButton";
import { Text } from "@/components/ui/text";
import { useAuthStore } from "@/store/authStore";
import { useFurnitureStore } from "@/store/furnitureStore";
import {
    addToWishList,
    fetchWishList,
    removeFromWishList,
} from "@/utils/wishlistApi";
import type { FurnitureItem } from "./types";

export default function FurnitureCard({ item }: { item: FurnitureItem }) {
    const router = useRouter();
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const { data: wishListData } = useQuery({
        queryKey: ["wishlist"],
        queryFn: () => fetchWishList(token!),
        enabled: !!token,
    });

    const wishListItem = wishListData?.items.find(
        (i) => i.skuId === item.sku.id,
    );
    const isInWishList = !!wishListItem;

    const addMutation = useMutation({
        mutationFn: (skuId: string) => addToWishList(token!, skuId),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    });

    const removeMutation = useMutation({
        mutationFn: (id: string) => removeFromWishList(token!, id),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    });

    function handleWishListPress() {
        if (isInWishList) {
            removeMutation.mutate(wishListItem!.id);
        } else {
            addMutation.mutate(item.sku.id);
        }
    }

    const name = item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `$${parseFloat(item.sku.price).toFixed(2)}`
        : "";

    function handlePress() {
        setSelectedItem(item);
        router.push(`/furniture/${item.sku.id}`);
    }

    return (
        <View style={{ flex: 1, margin: 8 }}>
            <Pressable onPress={handlePress}>
                {/* Image area */}
                <View
                    style={{
                        aspectRatio: 1,
                        backgroundColor: "#f3f4f6",
                        borderRadius: 8,
                        marginBottom: 8,
                        overflow: "hidden",
                    }}
                >
                    {item.images[0]?.path ? (
                        <Image
                            source={item.images[0].path}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                            transition={150}
                        />
                    ) : null}
                    <IconButton
                        name={isInWishList ? "cart" : "cart-outline"}
                        onPress={handleWishListPress}
                        size={20}
                        color={isInWishList ? "#000" : "#999"}
                        className="absolute bottom-2 right-2"
                    />
                </View>
                {/* Info */}
                <Text size="xs" className="text-orange-500">
                    {category}
                </Text>
                <Text size="sm" bold>
                    {name}
                </Text>
                <Text size="sm">{price}</Text>
            </Pressable>
        </View>
    );
}
