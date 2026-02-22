import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";

export function useAddToWishlist() {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ["wishlist", "add"],
        mutationFn: async (skuId: string) => {
            const client = createClient(token!);
            const res = await client.api.wishlist.$post({ json: { skuId } });
            if (!res.ok) throw new Error("Failed to add to wishlist");
            return res.json();
        },
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    });
}
