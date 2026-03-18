import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type DeleteStyleBoardInput = {
    vbId: string;
};
const useDeleteStyleBoard = () => {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const {
        mutateAsync: deleteStyleBoard,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async ({ vbId }: DeleteStyleBoardInput) => {
            if (!token) throw new Error("No token");
            const client = createClient(token);

            const res = await client.api.visionboard[vbId].$delete();
            if (!res.ok) {
                console.error("Failed to delete StyleBoard:", res);
                throw new Error("Failed to delete StyleBoard");
            }
            console.log("StyleBoard deleted successfully:");
            return res.json();
        },
        onSuccess: async () => {
            await queryClient.refetchQueries({ queryKey: ["visionboard"] });
        },
    });

    return { deleteStyleBoard, isPending, isError };
};

export default useDeleteStyleBoard;
