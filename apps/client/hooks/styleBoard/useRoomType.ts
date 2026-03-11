import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const useRoomType = () => {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const {
        data: { roomTypes } = {},
        isLoading,
        error,
    } = useQuery({
        queryKey: ["roomType"],
        queryFn: async () => {
            if (!token) throw new Error("No auth token found");

            const client = createClient(token);
            const res = await client.api.roomType.$get();

            if (!res.ok) throw new Error("Failed to fetch room types");

            return res.json();
        },
    });

    const {
        mutateAsync: updateRoomType,
        isPending: isUpdating,
        isError: isUpdateError,
    } = useMutation({
        mutationFn: async (payload: {
            id: string;
            selectedRoomTypeIds: string[];
        }) => {
            if (!token) throw new Error("No auth token found");

            const client = createClient(token);
            const res = await (client.api.visionboard[":id"] as any).$patch({
                param: { id: payload.id },
                form: { selectedRoomTypeIds: JSON.stringify(payload.selectedRoomTypeIds) },
            });

            if (!res.ok) throw new Error("Failed to update room type");

            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["visionboard"] });
        },
    });

    return {
        roomTypes,
        isLoading,
        error,
        updateRoomType,
        isUpdating,
        isUpdateError,
    };
};

export default useRoomType;
