import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import type { WishlistItem } from "@/components/wishlist/WishlistItemCard";
import { useAuthStore } from "@/store/authStore";
import { useToastStore } from "@/store/toastStore";
import createClient from "@/utils/honoClient";

async function fetchWishlist(token: string): Promise<WishlistItem[]> {
    const client = createClient(token);
    const res = await client.api.wishlist.$get();
    if (!res.ok) {
        throw new Error(
            `Failed to fetch wishlist: ${res.status} ${res.statusText}`,
        );
    }
    const body = await res.json();
    return body.items as WishlistItem[];
}

export function useWishlist() {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();
    const show = useToastStore((s) => s.show);

    useFocusEffect(
        useCallback(() => {
            queryClient.invalidateQueries({ queryKey: ["wishlist"] });
        }, [queryClient]),
    );

    const { data: items = [], isPending } = useQuery({
        queryKey: ["wishlist", "list"],
        queryFn: () => fetchWishlist(token!),
        enabled: !!token,
    });

    const { mutate: updateQuantity } = useMutation({
        mutationKey: ["wishlist", "quantity"],
        mutationFn: async ({
            id,
            action,
        }: {
            id: string;
            action: "increment" | "decrement";
        }) => {
            const client = createClient(token!);
            const res = await client.api.wishlist[":id"][action].$post({
                param: { id },
            });
            if (!res.ok) throw new Error(`Failed to ${action}`);
        },
        onMutate: async ({ id, action }) => {
            await queryClient.cancelQueries({ queryKey: ["wishlist", "list"] });
            const previous = queryClient.getQueryData<WishlistItem[]>([
                "wishlist",
                "list",
            ]);
            queryClient.setQueryData<WishlistItem[]>(
                ["wishlist", "list"],
                (old = []) =>
                    old.flatMap((item) => {
                        if (item.id !== id) return [item];
                        if (action === "decrement" && (item.quantity ?? 1) <= 1)
                            return [];
                        return [
                            {
                                ...item,
                                quantity:
                                    action === "increment"
                                        ? (item.quantity ?? 1) + 1
                                        : (item.quantity ?? 1) - 1,
                            },
                        ];
                    }),
            );
            return { previous };
        },
        onError: (_err, _vars, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    ["wishlist", "list"],
                    context.previous,
                );
            }
        },
    });

    const { mutate: updateStatus } = useMutation({
        mutationKey: ["wishlist", "status"],
        mutationFn: async ({
            id,
            status,
        }: {
            id: string;
            status: "pending" | "bought";
        }) => {
            const client = createClient(token!);
            const res = await client.api.wishlist[":id"].$patch({
                param: { id },
                json: { status },
            });
            if (!res.ok)
                throw new Error("Failed to update wishlist item status");
            return res.json();
        },
        onMutate: async ({ id, status }) => {
            await queryClient.cancelQueries({ queryKey: ["wishlist", "list"] });
            const previous = queryClient.getQueryData<WishlistItem[]>([
                "wishlist",
                "list",
            ]);
            queryClient.setQueryData<WishlistItem[]>(
                ["wishlist", "list"],
                (old = []) =>
                    old.map((item) =>
                        item.id === id ? { ...item, status } : item,
                    ),
            );
            return { previous };
        },
        onSuccess: (_data, { status }) => {
            show(
                status === "bought" ? "Marked as purchased" : "Moved back to wishlist",
                "success",
            );
        },
        onError: (_err, _vars, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    ["wishlist", "list"],
                    context.previous,
                );
            }
        },
    });

    const { mutate: removeItem } = useMutation({
        mutationKey: ["wishlist", "remove"],
        mutationFn: async (id: string) => {
            const client = createClient(token!);
            const res = await client.api.wishlist[":id"].$delete({
                param: { id },
            });
            if (!res.ok) throw new Error("Failed to remove from wishlist");
            return res.json();
        },
        onMutate: async (id: string) => {
            await queryClient.cancelQueries({ queryKey: ["wishlist", "list"] });
            const previous = queryClient.getQueryData<WishlistItem[]>([
                "wishlist",
                "list",
            ]);
            queryClient.setQueryData<WishlistItem[]>(
                ["wishlist", "list"],
                (old = []) => old.filter((item) => item.id !== id),
            );
            return { previous };
        },
        onSuccess: () => {
            show("Removed from wishlist", "success");
        },
        onError: (_err, _vars, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    ["wishlist", "list"],
                    context.previous,
                );
            }
        },
    });

    const pendingItems = items.filter((i) => i.status === "pending");
    const boughtItems = items.filter((i) => i.status === "bought");
    const isEmpty = !isPending && items.length === 0;

    return {
        isPending,
        isEmpty,
        pendingItems,
        boughtItems,
        updateQuantity,
        updateStatus,
        removeItem,
    };
}
