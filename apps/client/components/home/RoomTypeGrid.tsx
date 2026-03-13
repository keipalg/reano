import {
    FlatList,
    View,
    ActivityIndicator,
    type ImageSourcePropType,
} from "react-native";
import { useRouter } from "expo-router";
import { useRoomTypes } from "@/hooks/useRoomTypes";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useFilterStore } from "@/store/filterStore";
import RoomTypeCard from "./RoomTypeCard";

// Normalize to alphanumeric only for robust matching regardless of spacing/punctuation
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const IMAGE_SCALE: Record<string, number> = {
    [normalize("Dining Room")]: 1.6,
    [normalize("Home Decor")]: 1.6,
};

const IMAGE_OFFSET_Y: Record<string, number> = {
    [normalize("Dining Room")]: 7,
};

const ROOM_ORDER_MAP: Record<string, number> = {
    [normalize("Bedroom")]: 0,
    [normalize("Living Room")]: 1,
    [normalize("Dining Room")]: 2,
    [normalize("Kitchen")]: 3,
    [normalize("Bathroom")]: 4,
    [normalize("Home Office")]: 5,
    [normalize("Entry way")]: 6,
    [normalize("Baby & Kids")]: 7,
    [normalize("Home Decor")]: 8,
};

const ROOM_IMAGES: Record<string, ImageSourcePropType> = {
    [normalize("Bedroom")]: require("@/assets/images/bedroom.webp"),
    [normalize("Living Room")]: require("@/assets/images/living.webp"),
    [normalize("Dining Room")]: require("@/assets/images/dining.webp"),
    [normalize("Kitchen")]: require("@/assets/images/kitchen.webp"),
    [normalize("Bathroom")]: require("@/assets/images/bathroom.webp"),
    [normalize("Home Office")]: require("@/assets/images/home-office.webp"),
    [normalize("Entry way")]: require("@/assets/images/entryway.webp"),
    [normalize("Baby & Kids")]: require("@/assets/images/baby-kids.webp"),
    [normalize("Home Decor")]: require("@/assets/images/home-decor.webp"),
};

export default function RoomTypeGrid() {
    const router = useRouter();
    const { roomTypes, isLoading } = useRoomTypes();
    const setSelectedRoomType = useRoomTypeStore(
        (state) => state.setSelectedRoomType,
    );
    const setFilters = useFilterStore((state) => state.setFilters);

    const sortedRoomTypes = [...roomTypes].sort((a, b) => {
        const aOrder = ROOM_ORDER_MAP[normalize(a.name)] ?? 999;
        const bOrder = ROOM_ORDER_MAP[normalize(b.name)] ?? 999;
        return aOrder - bOrder;
    });

    if (isLoading) {
        return (
            <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#6B7280" />
            </View>
        );
    }

    return (
        <FlatList
            data={sortedRoomTypes}
            keyExtractor={(item) => item.id}
            numColumns={3}
            scrollEnabled={false}
            columnWrapperStyle={{ gap: 24 }}
            contentContainerStyle={{ gap: 16 }}
            renderItem={({ item }) => (
                <RoomTypeCard
                    name={item.name}
                    imageSource={ROOM_IMAGES[normalize(item.name)]}
                    imageScale={IMAGE_SCALE[normalize(item.name)]}
                    imageOffsetY={IMAGE_OFFSET_Y[normalize(item.name)]}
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
