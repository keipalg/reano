import GorhomBottomSheet from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

import { Text } from "@/components/ui/text";
import SearchBar from "@/components/common/search/SearchBar";
import { useFilterStore } from "@/store/filterStore";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useARFurnitureStore } from "@/store/arStore";
import { useFurnitureList } from "@/hooks/furniture/useFurnitureList";
import FurnitureCard from "./furnitureCard";

// Defined outside component so GorhomBottomSheet never sees a new component type
function DragHandle() {
    return (
        <View className="bg-white pt-3 pb-1 rounded-t-2xl">
            <View className="w-10 h-1 bg-gray-300 rounded self-center" />
        </View>
    );
}

export default function FurnitureListBottomSheet() {
    const bottomSheetRef = useRef<GorhomBottomSheet>(null);
    const router = useRouter();
    const filters = useFilterStore();
    const selectedRoomType = useRoomTypeStore(
        (state) => state.selectedRoomType,
    );
    const isFurnitureSheetOpen = useARFurnitureStore(
        (state) => state.isFurnitureSheetOpen,
    );
    const setFurnitureSheetOpen = useARFurnitureStore(
        (state) => state.setFurnitureSheetOpen,
    );
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const { items: allItems, isLoading } = useFurnitureList();

    useEffect(() => {
        if (!isFurnitureSheetOpen) {
            bottomSheetRef.current?.close();
        }
    }, [isFurnitureSheetOpen]);

    const handleOpen = () => {
        setFurnitureSheetOpen(true);
        bottomSheetRef.current?.snapToIndex(0);
    };

    const handleSearchClose = () => {
        setIsSearchOpen(false);
        setSearchQuery("");
    };

    const items = searchQuery
        ? allItems.filter((item) =>
              item.sku.name.toLowerCase().includes(searchQuery.toLowerCase()),
          )
        : allItems;

    return (
        <>
            {/* Always-visible peek pinned to the bottom */}
            <Pressable
                onPress={handleOpen}
                className="absolute bottom-0 left-0 right-0 bg-white pt-3 px-8 pb-9 rounded-t-2xl"
            >
                <View className="w-10 h-1 rounded self-center mb-3" />
                <Text bold size="lg">
                    Furniture For You
                </Text>
                <Text size="sm">Tap to add furniture to your space.</Text>
            </Pressable>

            {/* Full expanded sheet */}
            <GorhomBottomSheet
                ref={bottomSheetRef}
                snapPoints={["90%"]}
                index={-1}
                handleComponent={DragHandle}
                onChange={(index) => setFurnitureSheetOpen(index >= 0)}
                enableDynamicSizing={false}
                enablePanDownToClose={true}
                enableContentPanningGesture={false}
                backgroundStyle={{
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                }}
            >
                {/* Single ScrollView child — header is sticky index 0 */}
                <ScrollView
                    stickyHeaderIndices={[0]}
                    contentContainerStyle={{
                        paddingHorizontal: 32,
                    }}
                >
                    {/* Sticky header: toggles between title/actions and search bar */}
                    <View className="bg-white pt-4 pb-3">
                        {isSearchOpen ? (
                            <View
                                className="flex-row items-center justify-between"
                                style={{ height: 40 }}
                            >
                                <SearchBar
                                    value={searchQuery}
                                    onChangeText={setSearchQuery}
                                />
                                <Pressable
                                    onPress={handleSearchClose}
                                    hitSlop={8}
                                >
                                    <ReanoIcon name="close" size={22} />
                                </Pressable>
                            </View>
                        ) : (
                            <View
                                className="flex-row items-center justify-between"
                                style={{ height: 40 }}
                            >
                                <Text bold size="2xl">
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
                                            <ReanoIcon
                                                name="filter"
                                                size={22}
                                            />
                                            {filters.activeCount > 0 ? (
                                                <View
                                                    className="absolute -top-1 -right-1 bg-reano-main-100 rounded-full items-center justify-center"
                                                    style={{
                                                        width: 16,
                                                        height: 16,
                                                    }}
                                                >
                                                    <Text
                                                        className="text-white font-bold"
                                                        style={{
                                                            fontSize: 9,
                                                            lineHeight: 16,
                                                            textAlign: "center",
                                                        }}
                                                    >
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
                                        <ReanoIcon name="search" size={22} />
                                    </Pressable>
                                </View>
                            </View>
                        )}
                    </View>

                    {/* Two-column grid */}
                    <View>
                        {items.length === 0 ? (
                            <View className="py-8 items-center">
                                <Text>
                                    {isLoading
                                        ? "Loading..."
                                        : "No furniture found."}
                                </Text>
                            </View>
                        ) : (
                            <View className="flex-row flex-wrap justify-between">
                                {items.map((item) => (
                                    <View
                                        key={item.sku.id}
                                        style={{ width: 160 }}
                                        className="pb-3"
                                    >
                                        <FurnitureCard
                                            item={item}
                                            onAddedToAR={() =>
                                                bottomSheetRef.current?.close()
                                            }
                                        />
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
