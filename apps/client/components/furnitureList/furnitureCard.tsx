import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Alert, Pressable, View } from "react-native";

import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

import { Text } from "@/components/ui/text";
import { useFurnitureStore } from "@/store/furnitureStore";
import type { FurnitureItem } from "./types";
import { useARFurnitureStore } from "@/store/arStore";
import { FurnitureModel } from "../ar/atTypes";
import { getArModelTypes } from "../ar/arModelTypes";

export default function FurnitureCard({
    item,
    onAddedToAR,
}: {
    item: FurnitureItem;
    onAddedToAR?: () => void;
}) {
    const addFurniture = useARFurnitureStore((state) => state.addFurniture);
    const removeFurniture = useARFurnitureStore(
        (state) => state.removeFurniture,
    );
    const placedItems = useARFurnitureStore((state) => state.placedItems);

    const isInAR = placedItems.some((p) => p.skuId === item.sku.id);

    const router = useRouter();
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);
    const name = item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `C$${parseFloat(item.sku.price).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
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
        onAddedToAR?.();
    }

    return (
        <View style={{ flex: 1, marginBottom: 8 }}>
            {/* Image area */}
            <Pressable onPress={handleLoadModelInAr}>
                <View
                    style={{
                        width: "100%",
                        aspectRatio: 152 / 172,
                        borderRadius: 8,
                        marginBottom: 8,
                        borderWidth: 2,
                        borderColor: isInAR ? "#CC5D28" : "transparent",
                    }}
                >
                    <View
                        style={{
                            flex: 1,
                            backgroundColor: "#f3f4f6",
                            borderRadius: 6,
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
                    </View>
                    {isInAR ? (
                        <View
                            style={{
                                position: "absolute",
                                top: 8,
                                right: 8,
                                width: 21,
                                height: 21,
                                borderRadius: 10.5,
                                backgroundColor: "#CC5D28",
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <ReanoIcon name="check" size={12} color="#fff" />
                        </View>
                    ) : null}
                    <View
                        style={{
                            position: "absolute",
                            bottom: 8,
                            right: 8,
                            width: 36,
                            height: 36,
                            borderRadius: 18,
                            backgroundColor: "rgba(233, 233, 233, 0.80)",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <ReanoIcon name="ar" size={24} />
                    </View>
                </View>
            </Pressable>
            {/* Info */}
            <Pressable onPress={handlePress}>
                <Text size="2xs" className="text-orange-500">
                    {category}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text
                        className="text-reano-body-primary"
                        style={{ flex: 1 }}
                        numberOfLines={1}
                    >
                        {name}
                    </Text>
                    <ReanoIcon name="right" size={20} />
                </View>
                <Text size="sm" className="font-reano-medium">{price}</Text>
            </Pressable>
        </View>
    );
}
