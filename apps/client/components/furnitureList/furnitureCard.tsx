import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Alert, Pressable, View } from "react-native";
import Svg, { Path } from "react-native-svg";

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
import { useARFurnitureStore } from "@/store/arStore";
import { FurnitureModel } from "../ar/atTypes";
import { getArModelTypes } from "../ar/arModelTypes";

export default function FurnitureCard({ item }: { item: FurnitureItem }) {
    const addFurniture = useARFurnitureStore((state) => state.addFurniture);
    const removeFurniture = useARFurnitureStore(
        (state) => state.removeFurniture,
    );
    const placedItems = useARFurnitureStore((state) => state.placedItems);

    const isInAR = placedItems.some((p) => p.skuId === item.sku.id);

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

    function handleLoadModelInAr() {
        if (!item.object_3d?.path) {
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
            path: item.object_3d.path,
            scale: item.object_3d.scale,
            position: [0, 0, 0],
            rotation: [0, 0, 0],
        };

        addFurniture(modelInfo);
    }

    return (
        <View style={{ flex: 1, margin: 8 }}>
            {/* Image area */}
            <Pressable onPress={handleLoadModelInAr}>
                <View
                    style={{
                        aspectRatio: 1,
                        backgroundColor: "#f3f4f6",
                        borderRadius: 8,
                        marginBottom: 8,
                        overflow: "hidden",
                        borderWidth: isInAR ? 3 : 0,
                        borderColor: "#f97316",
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
                    <Pressable
                        onPress={handlePress}
                        hitSlop={8}
                        className="absolute top-2 right-2"
                    >
                        <Svg
                            width={24}
                            height={24}
                            viewBox="0 0 24 24"
                            fill="none"
                        >
                            <Path
                                d="M8.79289 5.29289C9.18342 4.90237 9.81643 4.90237 10.207 5.29289L16.207 11.2929C16.5975 11.6834 16.5975 12.3164 16.207 12.707L10.207 18.707C9.81643 19.0975 9.18342 19.0975 8.79289 18.707C8.40237 18.3164 8.40237 17.6834 8.79289 17.2929L14.0859 11.9999L8.79289 6.70696C8.40237 6.31643 8.40237 5.68342 8.79289 5.29289Z"
                                fill="#262626"
                            />
                        </Svg>
                    </Pressable>
                </View>
            </Pressable>
            {/* Info */}
            <Text size="xs" className="text-orange-500">
                {category}
            </Text>
            <Text size="sm" bold>
                {name}
            </Text>
            <Text size="sm">{price}</Text>
        </View>
    );
}
