import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useQuery } from "@tanstack/react-query";

export type VbColorPalette = {
    id: string;
    title: string;
    colors: string[];
};

export function useVbColorPalettes() {
    const token = useAuthStore((state) => state.token);

    return useQuery({
        queryKey: ["vb-color-palettes"],
        queryFn: async () => {
            const client = createClient(token ?? "");
            const res = await client.api.visionboard.colors.$get();
            if (!res.ok) throw new Error("Failed to fetch VB color palettes");
            const json = await res.json();
            return json.boards as VbColorPalette[];
        },
        enabled: !!token,
    });
}
