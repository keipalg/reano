import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { useFurnitureStore } from "@/store/furnitureStore";
import type { FurnitureItem } from "./types";

export default function FurnitureCard({ item }: { item: FurnitureItem }) {
    const router = useRouter();
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);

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
