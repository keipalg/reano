import { useAuthStore } from "@/store/authStore";
import type { Surface } from "@/store/recolouringStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import createClient from "@/utils/honoClient";
import { useMutation } from "@tanstack/react-query";

export function useEnhanceImage() {
    const token = useAuthStore((state) => state.token);
    const setEnhancedImage = useRecolouringStore(
        (state) => state.setEnhancedImage,
    );

    const {
        mutate: enhanceImage,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async ({
            uri,
            mimeType,
            colorHex,
            area,
        }: {
            uri: string;
            mimeType: string;
            colorHex: string;
            area: Surface;
        }) => {
            const client = createClient(token ?? "");
            const extension = mimeType.split("/")[1];
            const res = await client.api.recolouring["enhance-image"].$post({
                form: {
                    file: {
                        uri,
                        type: mimeType,
                        name: `image.${extension}`,
                    } as unknown as File,
                    colorHex,
                    area,
                },
            });

            if (!res.ok) {
                throw new Error("[Image Recolouring] Failed to enhance image");
            }

            return res.json();
        },
        onSuccess: (data, { colorHex, area }) =>
            setEnhancedImage(colorHex, area, data.url, data.tempPath),
    });

    return { enhanceImage, isPending, isError };
}
