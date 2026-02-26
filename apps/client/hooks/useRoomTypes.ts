import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import {
    fetchRoomTypesWithCategories,
    type RoomTypeWithCategories,
} from "@/utils/furnitureApi";

export function useRoomTypes(): {
    roomTypes: RoomTypeWithCategories[];
    isLoading: boolean;
} {
    const token = useAuthStore((state) => state.token);

    const { data, isLoading } = useQuery({
        queryKey: ["roomTypes"],
        queryFn: () => fetchRoomTypesWithCategories(token!),
        enabled: !!token,
    });

    return {
        roomTypes: data ?? [],
        isLoading,
    };
}
