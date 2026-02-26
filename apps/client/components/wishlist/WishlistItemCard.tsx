import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Linking, Pressable, View } from "react-native";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";

export type WishlistItem = {
    id: string;
    skuId: string | null;
    status: string | null;
    quantity: number | null;
    furnitureName: string | null;
    imageUrl: string | null;
    skuPrice: string | null;
    skuName: string | null;
    retailerName: string | null;
    retailerPageUrl: string | null;
};

type Props = {
    item: WishlistItem;
    onPress?: () => void;
    onIncrement: () => void;
    onDecrement: () => void;
    showStepper?: boolean;
};

export default function WishlistItemCard({
    item,
    onPress,
    onIncrement,
    onDecrement,
    showStepper = true,
}: Props) {
    const price = item.skuPrice
        ? `C$${parseFloat(item.skuPrice).toFixed(2)}`
        : null;

    return (
        <Pressable onPress={onPress} className="mb-3">
            <Card size="md" variant="outline" className="rounded-2xl bg-white">
                <View className="flex-row gap-3">
                    {/* Thumbnail */}
                    <View className="w-32 aspect-square bg-gray-100 rounded-lg overflow-hidden items-center justify-center">
                        {item.imageUrl ? (
                            <Image
                                source={item.imageUrl}
                                style={{ width: "100%", height: "100%" }}
                                contentFit="cover"
                            />
                        ) : (
                            <Ionicons
                                name="image-outline"
                                size={32}
                                color="#ccc"
                            />
                        )}
                    </View>

                    {/* Product info */}
                    <View className="flex-1 justify-center gap-1">
                        {item.furnitureName ? (
                            <Text bold numberOfLines={2}>
                                {item.furnitureName}
                            </Text>
                        ) : null}
                        {item.skuName ? (
                            <Text
                                size="sm"
                                className="text-gray-500"
                                numberOfLines={1}
                            >
                                {item.skuName}
                            </Text>
                        ) : null}
                        {item.retailerName ? (
                            item.retailerPageUrl ? (
                                <Pressable
                                    onPress={() =>
                                        Linking.openURL(item.retailerPageUrl!)
                                    }
                                    hitSlop={8}
                                >
                                    <Text
                                        size="sm"
                                        className="text-orange-500"
                                        numberOfLines={1}
                                    >
                                        Buy at {item.retailerName}
                                    </Text>
                                </Pressable>
                            ) : (
                                <Text
                                    size="sm"
                                    className="text-gray-500"
                                    numberOfLines={1}
                                >
                                    {item.retailerName}
                                </Text>
                            )
                        ) : null}
                        {price ? (
                            <Text
                                size="xl"
                                className="text-gray-700 font-semibold pt-6"
                            >
                                {price}
                            </Text>
                        ) : null}
                    </View>

                    {showStepper ? (
                        /* Quantity stepper */
                        <View className="items-center justify-between py-1">
                            <Pressable
                                onPress={onIncrement}
                                className="w-8 h-8 bg-gray-100 items-center justify-center"
                                hitSlop={8}
                            >
                                <Ionicons name="add" size={18} color="#000" />
                            </Pressable>
                            <Text className="font-medium text-base">
                                {item.quantity ?? 1}
                            </Text>
                            <Pressable
                                onPress={onDecrement}
                                className="w-8 h-8 bg-gray-100 items-center justify-center"
                                hitSlop={8}
                            >
                                <Ionicons
                                    name="remove"
                                    size={18}
                                    color="#000"
                                />
                            </Pressable>
                        </View>
                    ) : null}
                </View>
            </Card>
        </Pressable>
    );
}
