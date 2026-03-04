import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Linking, ScrollView, View, useWindowDimensions } from "react-native";

import AccordionRow from "@/components/common/AccordionRow";
import ColorSwatch from "@/components/furnitureDetail/ColorSwatch";
import PaginationDots from "@/components/common/PaginationDots";
import BackButton from "@/components/common/button/BackButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import { Text } from "@/components/ui/text";
import { useAuthStore } from "@/store/authStore";
import { fetchFurnitureList } from "@/utils/furnitureApi";

export default function WishlistFurnitureDetailScreen() {
    const router = useRouter();
    const { skuId } = useLocalSearchParams<{ skuId: string }>();
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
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

    const item = useMemo(
        () => allItems?.find((i) => i.sku.id === skuId) ?? null,
        [allItems, skuId],
    );

    const images = useMemo(
        () => item?.images.map((img) => img.path) ?? [],
        [item?.images],
    );

    useEffect(() => {
        if (images.length > 1) {
            Image.prefetch(images);
        }
    }, [images]);

    useEffect(() => {
        setActiveImageIndex(0);
    }, [skuId]);

    // While furniture list is loading, render nothing
    if (!item && allItems === undefined) return null;

    // Item not found after data loaded — go back
    if (!item) {
        router.back();
        return null;
    }

    const name = item.sku.name;
    const category = item.furniture_category?.name ?? "";
    const price = item.sku.price
        ? `C$${parseFloat(item.sku.price).toFixed(2)}`
        : "";
    const brandName = item.brand?.name ?? null;
    const brandUrl = item.brand?.websiteUrl ?? null;
    const retailerName = item.retailer?.name ?? null;
    const retailerUrl = item.sku.retailerPageUrl ?? null;
    const description = item.furniture?.description ?? "";

    return (
        <View className="flex-1 bg-white">
            <BackButton />
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Image carousel — full screen height */}
                <View
                    style={{ width: screenWidth, height: screenHeight * 0.55 }}
                    className="bg-gray-100"
                >
                    {images.length > 0 ? (
                        <ScrollView
                            key={skuId}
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
                                color="#ccc"
                            />
                        </View>
                    )}

                    {/* Dot indicators overlaid at bottom of image */}
                    <View className="absolute bottom-6 left-0 right-0">
                        <PaginationDots
                            count={images.length}
                            activeIndex={activeImageIndex}
                        />
                    </View>
                </View>

                {/* Info block */}
                <View className="px-4 mt-4">
                    {/* Category / Name / Price */}
                    <Text className="text-reano-main-100 text-reano-helper uppercase">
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

                    {/* Brand link */}
                    <View className="mt-2 gap-1">
                        {brandName ? (
                            <View className="flex-row items-center gap-2">
                                <Text size="sm" className="text-gray-400 w-16">
                                    Brand
                                </Text>
                                {brandUrl ? (
                                    <Text
                                        size="sm"
                                        className="text-orange-500"
                                        onPress={() =>
                                            Linking.openURL(brandUrl)
                                        }
                                    >
                                        {brandName}
                                    </Text>
                                ) : (
                                    <Text size="sm">{brandName}</Text>
                                )}
                            </View>
                        ) : null}
                    </View>

                    {/* Colour */}
                    {item.sku.color ? (
                        <View className="mt-4">
                            <Text size="sm" className="text-gray-500 mb-2">
                                Colour
                            </Text>
                            <ColorSwatch color={item.sku.color} selected />
                        </View>
                    ) : null}

                    {/* Buy at retailer */}
                    <View className="mt-6">
                        <PrimaryButton
                            onPress={() =>
                                retailerUrl
                                    ? Linking.openURL(retailerUrl)
                                    : undefined
                            }
                        >
                            {retailerName
                                ? `Buy at ${retailerName}`
                                : "Buy Now"}
                        </PrimaryButton>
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
        </View>
    );
}
