import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useToastStore } from "@/store/toastStore";

export function useFurnitureWishlist(skuId: string) {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();
    const showToast = useToastStore((state) => state.show);

    const { data: wishListData } = useQuery({
        queryKey: ["wishlist"],
        queryFn: async () => {
            const res = await createClient(token!).api.wishlist.$get();
            if (!res.ok) throw new Error("Failed to fetch wishlist");
            return res.json();
        },
        enabled: !!token,
    });

    const wishListItem = wishListData?.items.find((i) => i.skuId === skuId);
    const isInWishList = !!wishListItem;

    const addMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await createClient(token!).api.wishlist.$post({
                json: { skuId: id },
            });
            if (!res.ok) throw new Error("Failed to add to wishlist");
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["wishlist"] });
            showToast("Added to wishlist", "success");
        },
    });

    const removeMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await createClient(token!).api.wishlist[":id"].$delete({
                param: { id },
            });
            if (!res.ok) throw new Error("Failed to remove from wishlist");
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["wishlist"] });
            showToast("Removed from wishlist", "success");
        },
    });

    function toggle() {
        if (isInWishList) {
            removeMutation.mutate(wishListItem!.id);
        } else {
            addMutation.mutate(skuId);
        }
    }

    return {
        isInWishList,
        toggle,
        isPending: addMutation.isPending || removeMutation.isPending,
    };
}
