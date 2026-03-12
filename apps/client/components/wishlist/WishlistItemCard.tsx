import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Linking, Pressable, View } from "react-native";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";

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
        ? `C$${parseFloat(item.skuPrice).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : null;

    return (
        <Pressable onPress={onPress} className="mb-3">
            <Card size="sm" variant="outline" className="rounded-lg bg-white border-2">
                <View className="flex-row gap-3">
                    {/* Thumbnail */}
                    <View className="w-24 aspect-square bg-gray-100 rounded-lg overflow-hidden items-center justify-center">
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
                    <View className="flex-1 justify-between">
                        <View className="gap-1">
                            {item.skuName ? (
                                <Text
                                    className="text-reano-body-secondary-regular"
                                    style={{ fontFamily: "RethinkSans_400Regular" }}
                                    numberOfLines={2}
                                >
                                    {item.skuName}
                                </Text>
                            ) : null}
                            {item.retailerName ? (
                                item.retailerPageUrl ? (
                                    <Pressable
                                        onPress={() =>
                                            Linking.openURL(
                                                item.retailerPageUrl!,
                                            )
                                        }
                                        hitSlop={8}
                                    >
                                        <Text
                                            size="sm"
                                            className="text-reano-main-100 underline"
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
                        </View>
                        {price ? (
                            <Text
                                className="text-reano-body-primary text-reano-neutral-100"
                                style={{ fontFamily: "RethinkSans_500Medium" }}
                            >
                                {price}
                            </Text>
                        ) : null}
                    </View>

                    {showStepper ? (
                        /* Quantity stepper */
                        <View className="items-center justify-between self-stretch">
                            <Pressable
                                onPress={onIncrement}
                                className="w-8 h-8 rounded-s4 items-center justify-center"
                                hitSlop={8}
                            >
                                {({ pressed }) => (
                                    <>
                                        <View
                                            style={{
                                                position: "absolute",
                                                top: 0, left: 0, right: 0, bottom: 0,
                                                borderRadius: 4,
                                                backgroundColor: pressed ? reanoColors.main[0] : reanoColors.neutral[30],
                                                ...(pressed && reanoShadows.default),
                                            }}
                                        />
                                        <ReanoIcon name="plus" size={10} color={pressed ? reanoColors.main[100] : undefined} />
                                    </>
                                )}
                            </Pressable>
                            <Text className="font-medium text-base">
                                {item.quantity ?? 1}
                            </Text>
                            <Pressable
                                onPress={onDecrement}
                                className="w-8 h-8 rounded-s4 items-center justify-center"
                                hitSlop={8}
                            >
                                {({ pressed }) => (
                                    <>
                                        <View
                                            style={{
                                                position: "absolute",
                                                top: 0, left: 0, right: 0, bottom: 0,
                                                borderRadius: 4,
                                                backgroundColor: pressed ? reanoColors.main[0] : reanoColors.neutral[30],
                                                ...(pressed && reanoShadows.default),
                                            }}
                                        />
                                        <ReanoIcon name="minus" size={10} color={pressed ? reanoColors.main[100] : undefined} />
                                    </>
                                )}
                            </Pressable>
                        </View>
                    ) : null}
                </View>
            </Card>
        </Pressable>
    );
}
