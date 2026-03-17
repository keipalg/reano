import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
    Linking,
    Pressable,
    ScrollView,
    View,
    useWindowDimensions,
} from "react-native";

import AccordionRow from "@/components/common/AccordionRow";
import PaginationDots from "@/components/common/PaginationDots";
import BackButton from "@/components/common/button/BackButton";
import ColorSwatch from "@/components/furnitureDetail/ColorSwatch";
import type { FurnitureItem } from "@/components/furnitureList/types";
import { Text } from "@/components/ui/text";
import { reanoColors } from "@/constants/colors";
import { hexToColorName } from "@/utils/colorUtils";

type Props = {
    item: FurnitureItem;
    allItems?: FurnitureItem[];
    onVariantSelect?: (variant: FurnitureItem) => void;
    actions: ReactNode;
};

export default function FurnitureDetailLayout({
    item,
    allItems,
    onVariantSelect,
    actions,
}: Props) {
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const scrollRef = useRef<ScrollView>(null);
    const carouselRef = useRef<ScrollView>(null);
    const descriptionRowRef = useRef<View>(null);
    const measurementsRowRef = useRef<View>(null);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [descriptionOpen, setDescriptionOpen] = useState(false);
    const [measurementsOpen, setMeasurementsOpen] = useState(false);

    function scrollToRow(ref: React.RefObject<View | null>) {
        setTimeout(() => {
            ref.current?.measureLayout(
                scrollRef.current as any,
                (_x, y) => scrollRef.current?.scrollTo({ y, animated: true }),
                () => {},
            );
        }, 50);
    }

    const images = useMemo(
        () => item.images.map((img) => img.path),
        [item.images],
    );

    useEffect(() => {
        if (images.length > 1) {
            Image.prefetch(images);
        }
    }, [images]);

    useEffect(() => {
        setActiveImageIndex(0);
    }, [item.sku.id]);

    const name = item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `C$${parseFloat(item.sku.price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : "";
    const brandName = item.brand?.name ?? null;
    const brandUrl = item.brand?.websiteUrl ?? null;
    const retailerName = item.retailer?.name ?? null;
    const retailerUrl = item.sku.retailerPageUrl ?? null;
    const description = item.furniture?.description ?? "";
    const color = item.sku.color;

    const colorVariants = allItems
        ? allItems.filter(
              (i) =>
                  i.furniture?.id != null &&
                  i.furniture.id === item.furniture?.id &&
                  i.sku.id !== item.sku.id &&
                  i.sku.color != null,
          )
        : [];

    const showColourSection = color || colorVariants.length > 0;

    return (
        <View className="flex-1 bg-white">
            <BackButton />
            <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
                {/* Image carousel */}
                <View
                    style={{ width: screenWidth, height: screenHeight * 0.55 }}
                    className="bg-gray-100"
                >
                    {images.length > 0 ? (
                        <ScrollView
                            key={item.sku.id}
                            ref={carouselRef}
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onMomentumScrollEnd={(e) => {
                                const index = Math.round(
                                    e.nativeEvent.contentOffset.x / screenWidth,
                                );
                                setActiveImageIndex(index);
                            }}
                        >
                            {images.map((uri, idx) => (
                                <Image
                                    key={idx}
                                    source={uri}
                                    style={{
                                        width: screenWidth,
                                        height: screenHeight * 0.55,
                                    }}
                                    contentFit="cover"
                                    transition={200}
                                    priority={idx === 0 ? "high" : "low"}
                                />
                            ))}
                        </ScrollView>
                    ) : (
                        <View className="flex-1 items-center justify-center">
                            <Ionicons
                                name="image-outline"
                                size={48}
                                color={reanoColors.neutral[50]}
                            />
                        </View>
                    )}
                </View>

                {/* Dot indicators */}
                <PaginationDots
                    count={images.length}
                    activeIndex={activeImageIndex}
                />

                {/* Info block */}
                <View className="px-8 mt-4 mb-6">
                    {/* Category / Name / Price */}
                    <Text size="xs" className="text-orange-500 uppercase">
                        {category}
                    </Text>
                    <View className="flex-row items-start justify-between mt-1">
                        <Text
                            size="lg"
                            className="font-reano-medium flex-1 pr-4"
                        >
                            {name}
                        </Text>
                        <Text size="lg" className="font-reano-medium">
                            {price}
                        </Text>
                    </View>

                    {/* Brand & Retailer links */}
                    <View className="mt-2 gap-1">
                        {brandName ? (
                            <View className="flex-row items-center gap-2">
                                <Text
                                    size="sm"
                                    className="text-reano-neutral-70 w-16"
                                >
                                    Brand
                                </Text>
                                {brandUrl ? (
                                    <Pressable
                                        onPress={() =>
                                            Linking.openURL(brandUrl)
                                        }
                                        hitSlop={8}
                                    >
                                        <Text
                                            size="sm"
                                            underline
                                            className="text-orange-500"
                                        >
                                            {brandName}
                                        </Text>
                                    </Pressable>
                                ) : (
                                    <Text size="sm">{brandName}</Text>
                                )}
                            </View>
                        ) : null}
                        {retailerName ? (
                            <View className="flex-row items-center gap-2">
                                <Text
                                    size="sm"
                                    className="text-reano-neutral-70 w-16"
                                >
                                    Shop at
                                </Text>
                                {retailerUrl ? (
                                    <Pressable
                                        onPress={() =>
                                            Linking.openURL(retailerUrl)
                                        }
                                        hitSlop={8}
                                    >
                                        <Text
                                            size="sm"
                                            underline
                                            className="text-orange-500"
                                        >
                                            {retailerName}
                                        </Text>
                                    </Pressable>
                                ) : (
                                    <Text size="sm">{retailerName}</Text>
                                )}
                            </View>
                        ) : null}
                    </View>

                    {/* Colour swatches */}
                    {showColourSection ? (
                        <View className="mt-5">
                            <View className="flex-row items-center gap-2 mb-2">
                                <Text size="sm" className="text-black">Colour</Text>
                                {color ? (
                                    <Text className="text-reano-body-tertiary text-black">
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
                                        onPress={
                                            onVariantSelect
                                                ? () => onVariantSelect(variant)
                                                : undefined
                                        }
                                    />
                                ))}
                            </View>
                        </View>
                    ) : null}

                    {/* Actions slot */}
                    <View className="mt-6">{actions}</View>

                    {/* Description accordion */}
                    <View ref={descriptionRowRef}>
                        <AccordionRow
                            label="Description"
                            open={descriptionOpen}
                            onToggle={() => {
                                const opening = !descriptionOpen;
                                setDescriptionOpen(opening);
                                if (opening) scrollToRow(descriptionRowRef);
                            }}
                            isFirst
                        >
                            {description ? (
                                <Text size="sm" className="text-black mt-3">
                                    {description}
                                </Text>
                            ) : null}
                        </AccordionRow>
                    </View>

                    {/* Measurements accordion */}
                    <View ref={measurementsRowRef}>
                        <AccordionRow
                            label="Measurements"
                            open={measurementsOpen}
                            onToggle={() => {
                                const opening = !measurementsOpen;
                                setMeasurementsOpen(opening);
                                if (opening) scrollToRow(measurementsRowRef);
                            }}
                            isLast
                        >
                            <View className="mt-3 gap-1">
                                {item.sku.width ? (
                                    <Text size="sm" className="text-black">
                                        Width: {item.sku.width}"
                                    </Text>
                                ) : null}
                                {item.sku.height ? (
                                    <Text size="sm" className="text-black">
                                        Height: {item.sku.height}"
                                    </Text>
                                ) : null}
                                {item.sku.depth ? (
                                    <Text size="sm" className="text-black">
                                        Depth: {item.sku.depth}"
                                    </Text>
                                ) : null}
                            </View>
                        </AccordionRow>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}
