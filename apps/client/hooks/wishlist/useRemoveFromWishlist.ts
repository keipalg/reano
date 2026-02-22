import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";

export function useRemoveFromWishlist() {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ["wishlist", "remove"],
        mutationFn: async (id: string) => {
            const client = createClient(token!);
            const res = await client.api.wishlist[":id"].$delete({
                param: { id },
            });
            if (!res.ok) throw new Error("Failed to remove from wishlist");
            return res.json();
        },
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    });
}
