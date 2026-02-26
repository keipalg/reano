import { FlatList, View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useRoomTypes } from "@/hooks/useRoomTypes";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useFilterStore } from "@/store/filterStore";
import RoomTypeCard from "./RoomTypeCard";

export default function RoomTypeGrid() {
    const router = useRouter();
    const { roomTypes, isLoading } = useRoomTypes();
    const setSelectedRoomType = useRoomTypeStore(
        (state) => state.setSelectedRoomType,
    );
    const setFilters = useFilterStore((state) => state.setFilters);

    if (isLoading) {
        return (
            <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#6B7280" />
            </View>
        );
    }

    return (
        <FlatList
            data={roomTypes}
            keyExtractor={(item) => item.id}
            numColumns={3}
            scrollEnabled={false}
            columnWrapperStyle={{ gap: 8 }}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }) => (
                <RoomTypeCard
                    name={item.name}
                    onPress={() => {
                        const categoryIds = item.roomFurniture
                            .map((rf) => rf.furnitureCategory?.id)
                            .filter((id): id is string => Boolean(id));
                        setSelectedRoomType({
                            id: item.id,
                            name: item.name,
                            categoryIds,
                        });
                        setFilters({ categoryIds });
                        router.push("/(tabs)/style");
                    }}
                />
            )}
        />
    );
}
