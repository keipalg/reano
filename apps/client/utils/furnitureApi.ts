import type { FurnitureItem } from "@/components/furnitureList/types";
import createClient from "@/utils/honoClient";

export const fetchFurnitureList = async (token: string) => {
    const client = createClient(token);
    const res = await client.api.furniture.$get({ query: {} });
    if (!res.ok) throw new Error("Failed to fetch furniture list");
    return (await res.json()) as FurnitureItem[];
};
