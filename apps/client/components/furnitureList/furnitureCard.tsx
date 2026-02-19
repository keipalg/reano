import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import type { FurnitureItem } from "./types";

export default function FurnitureCard({ item }: { item: FurnitureItem }) {
    const name = item.furniture?.name ?? item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `$${parseFloat(item.sku.price).toFixed(2)}`
        : "";

    return (
        <View style={{ flex: 1, margin: 8 }}>
            <Pressable>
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
                    {item.furniture_image?.path ? (
                        <Image
                            source={{ uri: item.furniture_image.path }}
                            style={{ width: "100%", height: "100%" }}
                            resizeMode="cover"
                        />
                    ) : null}
                    <Pressable className="absolute bottom-2 right-2">
                        <Ionicons name="cart-outline" size={20} color="#999" />
                    </Pressable>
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
