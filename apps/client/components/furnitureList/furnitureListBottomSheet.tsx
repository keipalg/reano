import GorhomBottomSheet, { BottomSheetFlatList } from "@gorhom/bottom-sheet";
import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { BottomSheetDragIndicator } from "@/components/ui/bottomsheet";
import { Text } from "@/components/ui/text";
import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import FurnitureCard from "./furnitureCard";
import type { FurnitureItem } from "./types";

const fetchFurnitureList = async (token: string) => {
    const client = createClient(token);
    const res = await client.api.furniture.$get({ query: {} });
    if (!res.ok) throw new Error("Failed to fetch furniture list");
    return (await res.json()) as FurnitureItem[];
};

export default function FurnitureListBottomSheet() {
    const bottomSheetRef = useRef<GorhomBottomSheet>(null);
    const token = useAuthStore((state) => state.token);

    const { data, isLoading } = useQuery({
        queryKey: ["furniture"],
        queryFn: () => fetchFurnitureList(token!),
        enabled: !!token,
    });

    const handleOpen = () => {
        bottomSheetRef.current?.snapToIndex(0);
    };

    const items = data
        ? data.filter(
              (item: FurnitureItem, index, self) =>
                  index === self.findIndex((t) => t.sku.id === item.sku.id),
          )
        : [];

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
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={false}
                enablePanDownToClose={true}
            >
                <BottomSheetFlatList
                    data={items}
                    keyExtractor={(item: FurnitureItem) => item.sku.id}
                    numColumns={2}
                    renderItem={({ item }: { item: FurnitureItem }) => (
                        <FurnitureCard item={item} />
                    )}
                    contentContainerStyle={{
                        paddingHorizontal: 8,
                        paddingBottom: 32,
                    }}
                    ListHeaderComponent={
                        <View>
                            <View className="flex-row items-center justify-between px-2 py-3">
                                <Text bold size="xl">
                                    Furniture For You
                                </Text>
                                <View className="flex-row gap-4">
                                    <Pressable>
                                        <Ionicons
                                            name="funnel-outline"
                                            size={22}
                                            color="#000"
                                        />
                                    </Pressable>
                                    <Pressable>
                                        <Ionicons
                                            name="search-outline"
                                            size={22}
                                            color="#000"
                                        />
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    }
                    ListEmptyComponent={
                        <View className="py-8 items-center">
                            <Text>
                                {isLoading
                                    ? "Loading..."
                                    : "No furniture found."}
                            </Text>
                        </View>
                    }
                />
            </GorhomBottomSheet>
        </>
    );
}
