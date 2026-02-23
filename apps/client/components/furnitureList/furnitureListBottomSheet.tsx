import GorhomBottomSheet from "@gorhom/bottom-sheet";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Text } from "@/components/ui/text";
import SearchBar from "@/components/common/search/SearchBar";
import { useAuthStore } from "@/store/authStore";
import { useFilterStore } from "@/store/filterStore";
import { fetchFurnitureList } from "@/utils/furnitureApi";
import FurnitureCard from "./furnitureCard";
import type { FurnitureItem } from "./types";

// Defined outside component so GorhomBottomSheet never sees a new component type
function DragHandle() {
    return (
        <View className="bg-white pt-3 pb-1">
            <View className="w-10 h-1 bg-gray-300 rounded self-center" />
        </View>
    );
}

export default function FurnitureListBottomSheet() {
    const bottomSheetRef = useRef<GorhomBottomSheet>(null);
    const router = useRouter();
    const token = useAuthStore((state) => state.token);
    const filters = useFilterStore();
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const activeFilters = {
        categoryIds: filters.categoryIds,
        brandIds: filters.brandIds,
        colors: filters.colors,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
    };

    const { data, isLoading } = useQuery({
        queryKey: ["furniture", activeFilters],
        queryFn: () => fetchFurnitureList(token!, activeFilters),
        enabled: !!token,
    });

    const handleOpen = () => {
        bottomSheetRef.current?.snapToIndex(0);
    };

    const handleSearchClose = () => {
        setIsSearchOpen(false);
        setSearchQuery("");
    };

    const uniqueItems = data
        ? data.filter(
              (item: FurnitureItem, index, self) =>
                  index === self.findIndex((t) => t.sku.id === item.sku.id),
          )
        : [];

    const items = searchQuery
        ? uniqueItems.filter((item) =>
              item.sku.name
                  .toLowerCase()
                  .includes(searchQuery.toLowerCase()),
          )
        : uniqueItems;

    return (
        <>
            {/* Always-visible peek pinned to the bottom */}
            <Pressable
                onPress={handleOpen}
                className="absolute bottom-0 left-0 right-0 bg-white pt-3 px-4 pb-6 rounded-t-xl"
            >
                <View className="w-10 h-1 bg-gray-300 rounded self-center mb-3" />
                <Text bold size="lg">
                    Furniture For You
                </Text>
                <Text size="sm">Swipe up to add furniture to your space.</Text>
            </Pressable>

            {/* Full expanded sheet */}
            <GorhomBottomSheet
                ref={bottomSheetRef}
                snapPoints={["90%"]}
                index={-1}
                handleComponent={DragHandle}
                enableDynamicSizing={false}
                enablePanDownToClose={true}
                enableContentPanningGesture={false}
            >
                {/* Single ScrollView child — header is sticky index 0 */}
                <ScrollView
                    stickyHeaderIndices={[0]}
                    contentContainerStyle={{ paddingBottom: 32 }}
                >
                    {/* Sticky header: toggles between title/actions and search bar */}
                    <View className="bg-white px-4 pt-2 pb-3">
                        {isSearchOpen ? (
                            <View className="flex-row items-center gap-3">
                                <SearchBar
                                    value={searchQuery}
                                    onChangeText={setSearchQuery}
                                />
                                <Pressable
                                    onPress={handleSearchClose}
                                    hitSlop={8}
                                >
                                    <Ionicons
                                        name="close"
                                        size={22}
                                        color="#374151"
                                    />
                                </Pressable>
                            </View>
                        ) : (
                            <View className="flex-row items-center justify-between">
                                <Text bold size="xl">
                                    Furniture For You
                                </Text>
                                <View className="flex-row gap-4">
                                    <Pressable
                                        onPress={() =>
                                            router.push("/furniture/filter")
                                        }
                                        hitSlop={16}
                                        style={{ padding: 4 }}
                                    >
                                        <View>
                                            <Ionicons
                                                name="funnel-outline"
                                                size={22}
                                                color="#000"
                                            />
                                            {filters.activeCount > 0 ? (
                                                <View className="absolute -top-1 -right-1 bg-orange-500 rounded-full w-4 h-4 items-center justify-center">
                                                    <Text className="text-white text-[9px] font-bold leading-none">
                                                        {filters.activeCount}
                                                    </Text>
                                                </View>
                                            ) : null}
                                        </View>
                                    </Pressable>
                                    <Pressable
                                        onPress={() => setIsSearchOpen(true)}
                                        hitSlop={16}
                                        style={{ padding: 4 }}
                                    >
                                        <Ionicons
                                            name="search-outline"
                                            size={22}
                                            color="#000"
                                        />
                                    </Pressable>
                                </View>
                            </View>
                        )}
                    </View>

                    {/* Two-column grid */}
                    <View className="px-2">
                        {items.length === 0 ? (
                            <View className="py-8 items-center">
                                <Text>
                                    {isLoading
                                        ? "Loading..."
                                        : "No furniture found."}
                                </Text>
                            </View>
                        ) : (
                            <View className="flex-row flex-wrap">
                                {items.map((item) => (
                                    <View
                                        key={item.sku.id}
                                        style={{ width: "50%" }}
                                    >
                                        <FurnitureCard item={item} />
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                </ScrollView>
            </GorhomBottomSheet>
        </>
    );
}
