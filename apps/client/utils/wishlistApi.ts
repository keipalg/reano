import createClient from "./honoClient";

export async function fetchWishList(token: string) {
    const res = await createClient(token).api.wishlist.$get();
    if (!res.ok) throw new Error("Failed to fetch wish list");
    return res.json();
}

export async function addToWishList(token: string, skuId: string) {
    const res = await createClient(token).api.wishlist.$post({
        json: { skuId },
    });
    if (!res.ok) throw new Error("Failed to add to wish list");
    return res.json();
}

export async function removeFromWishList(token: string, id: string) {
    const res = await createClient(token).api.wishlist[":id"].$delete({
        param: { id },
    });
    if (!res.ok) throw new Error("Failed to remove from wish list");
    return res.json();
}
