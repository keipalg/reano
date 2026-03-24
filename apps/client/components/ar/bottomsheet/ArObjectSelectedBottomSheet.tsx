import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { type RefObject } from "react";
import { View } from "react-native";
import { OutlinedIconButton } from "@/components/common/button/OutlinedIconButton";
import { WishlistButton } from "@/components/common/button/WishlistButton";
import { reanoColors } from "@/constants/colors";
import ColorSwatch from "@/components/furnitureDetail/ColorSwatch";
import type { FurnitureItem } from "@/components/furnitureList/types";
import { Text } from "@/components/ui/text";
import { useFurnitureWishlist } from "@/hooks/wishlist/useFurnitureWishlist";
import { hexToColorName } from "@/utils/colorUtils";
import { useFurnitureStore } from "@/store/furnitureStore";

function DragHandle() {
    return (
        <View className="bg-white pt-3 pb-1 rounded-t-[18px]">
            <View className="w-10 h-1 bg-gray-300 rounded self-center" />
        </View>
    );
}

type Props = {
    sheetRef: RefObject<BottomSheet | null>;
    item: FurnitureItem | null;
    allItems: FurnitureItem[];
    onClose: () => void;
    onVariantSelect: (variant: FurnitureItem) => void;
};

function SheetContent({
    item,
    allItems,
    sheetRef,
    onVariantSelect,
}: {
    item: FurnitureItem;
    allItems: FurnitureItem[];
    sheetRef: RefObject<BottomSheet | null>;
    onVariantSelect: (variant: FurnitureItem) => void;
}) {
    const router = useRouter();
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);
    const { isInWishList, toggle: toggleWishlist } = useFurnitureWishlist(
        item.sku.id,
    );

    const name = item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `C$${parseFloat(item.sku.price).toFixed(2)}`
        : "";
    const color = item.sku.color;

    const colorVariants = allItems.filter(
        (i) =>
            i.furniture?.id != null &&
            i.furniture.id === item.furniture?.id &&
            i.sku.id !== item.sku.id &&
            i.sku.color != null,
    );
    const showColourSection = color || colorVariants.length > 0;

    function handleSeeDetails() {
        setSelectedItem(item);
        sheetRef.current?.close();
        router.push("/ar/furniture-detail");
    }

    return (
        <BottomSheetView className="px-8 pb-5 bg-white">
            {/* Product info */}
            <View className="mb-5">
                <Text size="xs" className="text-orange-500 mt-2 uppercase mb-1">
                    {category}
                </Text>
                <View className="flex-row items-start justify-between">
                    <Text bold className="flex-1 text-base font-medium pr-2">
                        {name}
                    </Text>
                    <Text bold className="text-base font-medium">
                        {price}
                    </Text>
                </View>

                {/* Colour swatches */}
                {showColourSection ? (
                    <View className="mt-3">
                        <View className="flex-row items-center gap-2 mb-2">
                            <Text className="text-black text-sm font-medium">Colour</Text>
                            {color ? (
                                <Text
                                    className="text-reano-body-tertiary text-black"
                                >
                                    {hexToColorName(color)}
                                </Text>
                            ) : null}
                        </View>
                        <View className="flex-row gap-3">
                            {color ? (
                                <ColorSwatch color={color} selected />
                            ) : null}
                            {colorVariants.map((variant) => (
                                <ColorSwatch
                                    key={variant.sku.id}
                                    color={variant.sku.color!}
                                    onPress={() => {
                                        onVariantSelect(variant);
                                    }}
                                />
                            ))}
                        </View>
                    </View>
                ) : null}
            </View>

            {/* Action buttons */}
            <View className="flex-row gap-3 mb-3">
                <OutlinedIconButton
                    icon="see-details"
                    label="See More Details"
                    onPress={handleSeeDetails}
                    variant="secondary"
                    className="flex-1"
                />
                <WishlistButton
                    isInWishList={isInWishList}
                    onPress={toggleWishlist}
                    variant="primary"
                />
            </View>
        </BottomSheetView>
    );
}

export function ArObjectSelectedBottomSheet({
    sheetRef,
    item,
    allItems,
    onClose,
    onVariantSelect,
}: Props) {
    return (
        <BottomSheet
            ref={sheetRef}
            index={-1}
            enableDynamicSizing
            enablePanDownToClose
            onClose={onClose}
            handleComponent={DragHandle}
            backgroundStyle={{
                backgroundColor: reanoColors.neutral[0],
                borderTopLeftRadius: 18,
                borderTopRightRadius: 18,
            }}
        >
            {item ? (
                <SheetContent
                    item={item}
                    allItems={allItems}
                    sheetRef={sheetRef}
                    onVariantSelect={onVariantSelect}
                />
            ) : (
                <BottomSheetView>{null}</BottomSheetView>
            )}
        </BottomSheet>
    );
}
