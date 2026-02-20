import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    Linking,
    Pressable,
    ScrollView,
    View,
    useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AccordionRow from "@/components/common/AccordionRow";
import PaginationDots from "@/components/common/PaginationDots";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import ColorSwatch from "@/components/furnitureDetail/ColorSwatch";
import SecondhandCard from "@/components/furnitureDetail/SecondhandCard";
import type { FurnitureItem } from "@/components/furnitureList/types";
import { Text } from "@/components/ui/text";
import { useAuthStore } from "@/store/authStore";
import { useFurnitureStore } from "@/store/furnitureStore";
import { fetchFurnitureList } from "@/utils/furnitureApi";

export default function FurnitureDetailScreen() {
    const router = useRouter();
    const { width: screenWidth } = useWindowDimensions();
    const item = useFurnitureStore((state) => state.selectedItem);
    const setSelectedItem = useFurnitureStore((state) => state.setSelectedItem);
    const token = useAuthStore((state) => state.token);
    const carouselRef = useRef<ScrollView>(null);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [descriptionOpen, setDescriptionOpen] = useState(false);
    const [measurementsOpen, setMeasurementsOpen] = useState(false);

    // Same query key as furnitureListBottomSheet — returns from cache, no extra request.
    const { data: allItems } = useQuery({
        queryKey: ["furniture"],
        queryFn: () => fetchFurnitureList(token!),
        enabled: !!token,
    });

    const images = useMemo(
        () => item?.images.map((img) => img.path) ?? [],
        [item?.images],
    );

    // Prefetch all images as soon as the list is known so swipes are instant.
    useEffect(() => {
        if (images.length > 1) {
            Image.prefetch(images);
        }
    }, [images]);

    // Reset dot indicator when SKU changes (carousel itself resets via key prop).
    useEffect(() => {
        setActiveImageIndex(0);
    }, [item?.sku.id]);

    // Early exit after all hooks — guards the render below from a null item.
    if (!item) {
        router.back();
        return null;
    }

    const name = item.furniture?.name ?? item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `C$${parseFloat(item.sku.price).toFixed(2)}`
        : "";
    const brandName = item.brand?.name ?? null;
    const brandUrl = item.brand?.websiteUrl ?? null;
    const retailerName = item.retailer?.name ?? null;
    const retailerUrl = item.sku.retailerPageUrl ?? null;
    const description = item.furniture?.description ?? "";
    const color = item.sku.color;

    // Other SKUs for the same furniture
    const colorVariants = (allItems ?? []).filter(
        (i) =>
            i.furniture?.id != null &&
            i.furniture.id === item.furniture?.id &&
            i.sku.id !== item.sku.id &&
            i.sku.color != null,
    );

    function handleVariantPress(variant: FurnitureItem) {
        // Don't replace the route — keep the component mounted so Image instances
        // stay alive and expo-image crossfades the source change instead of
        // fading from transparent (the blink).
        setSelectedItem(variant);
    }

    const showColourSection = color || colorVariants.length > 0;

    return (
        <SafeAreaView className="flex-1 bg-white">
            {/* Back button */}
            <Pressable
                onPress={() => router.back()}
                className="px-4 pt-2 pb-2"
                hitSlop={12}
            >
                <Ionicons name="chevron-back" size={24} color="#000" />
            </Pressable>

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Image carousel */}
                <View
                    style={{ width: screenWidth }}
                    className="aspect-square bg-gray-100"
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
                                        aspectRatio: 1,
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
                                color="#ccc"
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
                <View className="px-4 mt-4">
                    {/* Category / Name / Price */}
                    <Text size="xs" className="text-orange-500 uppercase">
                        {category}
                    </Text>
                    <View className="flex-row items-start justify-between mt-1">
                        <Text bold size="lg" className="flex-1 pr-4">
                            {name}
                        </Text>
                        <Text bold size="lg">
                            {price}
                        </Text>
                    </View>

                    {/* Brand & Retailer links */}
                    <View className="mt-2 gap-1">
                        {brandName ? (
                            <View className="flex-row items-center gap-2">
                                <Text size="sm" className="text-gray-400 w-16">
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
                                <Text size="sm" className="text-gray-400 w-16">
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
                            <Text size="sm" className="text-gray-500 mb-2">
                                Colour
                            </Text>
                            <View className="flex-row gap-3">
                                {color ? (
                                    <ColorSwatch color={color} selected />
                                ) : null}
                                {colorVariants.map((variant) => (
                                    <ColorSwatch
                                        key={variant.sku.id}
                                        color={variant.sku.color!}
                                        onPress={() =>
                                            handleVariantPress(variant)
                                        }
                                    />
                                ))}
                            </View>
                        </View>
                    ) : null}

                    {/* Try in your room + Wishlist */}
                    <View className="flex-row gap-3 mt-6">
                        <PrimaryButton onPress={() => {}} className="flex-1">
                            Try in your room
                        </PrimaryButton>
                        <Pressable
                            onPress={() => {}}
                            className="bg-gray-100 rounded-xl items-center justify-center aspect-square"
                        >
                            <Ionicons
                                name="cart-outline"
                                size={24}
                                color="#000"
                            />
                        </Pressable>
                    </View>

                    {/* Check Secondhand */}
                    <View className="mt-6">
                        <Text bold size="sm" className="mb-3">
                            Check Secondhand
                        </Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                        >
                            <SecondhandCard />
                            <SecondhandCard />
                        </ScrollView>
                    </View>

                    {/* Description accordion */}
                    <AccordionRow
                        label="Description"
                        open={descriptionOpen}
                        onToggle={() => setDescriptionOpen(!descriptionOpen)}
                    >
                        {description ? (
                            <Text size="sm" className="text-gray-600 mt-3">
                                {description}
                            </Text>
                        ) : null}
                    </AccordionRow>

                    {/* Measurements accordion */}
                    <AccordionRow
                        label="Measurements"
                        open={measurementsOpen}
                        onToggle={() => setMeasurementsOpen(!measurementsOpen)}
                        isLast
                    >
                        <View className="mt-3 gap-1">
                            {item.sku.width ? (
                                <Text size="sm" className="text-gray-600">
                                    Width: {item.sku.width}
                                </Text>
                            ) : null}
                            {item.sku.height ? (
                                <Text size="sm" className="text-gray-600">
                                    Height: {item.sku.height}
                                </Text>
                            ) : null}
                            {item.sku.depth ? (
                                <Text size="sm" className="text-gray-600">
                                    Depth: {item.sku.depth}
                                </Text>
                            ) : null}
                        </View>
                    </AccordionRow>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
