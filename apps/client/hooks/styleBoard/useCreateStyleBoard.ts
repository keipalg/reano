import { useAuthStore } from "@/store/authStore";
import { localImage } from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type CreateStyleBoardInput = {
    images: localImage[];
    roomTypeIds: string[];
    screenshotUri: string;
};

const useCreateStyleBoard = () => {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const {
        mutateAsync: createStyleBoard,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async ({
            images,
            roomTypeIds,
            screenshotUri,
        }: CreateStyleBoardInput) => {
            if (!token) throw new Error("No token");
            const client = createClient(token);

            const res = await client.api.visionboard.$post({
                form: {
                    meta: JSON.stringify(images),
                    imageFiles: images.map((img) => ({
                        uri: img.file.uri,
                        name: img.file.name,
                        type: img.file.type,
                    })) as unknown as File[],
                    roomTypeIds: JSON.stringify(roomTypeIds),
                    screenshotFile: {
                        uri: screenshotUri,
                        name: `screenshot-${Date.now()}.png`,
                        type: "image/png",
                    },
                },
            });

            if (!res.ok) {
                const errorText = await res.text();
                console.error("Failed to create StyleBoard:", errorText);
                throw new Error("Failed to create StyleBoard");
            }
            const data = await res.json();
            console.log(
                "[StyleBoard] Created successfully — id:",
                data.id,
                "title:",
                data.title,
                "keywords:",
                data.keywords?.map((k: any) => k.keyword),
                "colors:",
                data.colors?.map((c: any) => c.hexCode),
            );
            return data;
        },
        onSuccess: async () => {
            await queryClient.refetchQueries({ queryKey: ["visionboard"] });
        },
    });

    return { createStyleBoard, isPending, isError };
};

export default useCreateStyleBoard;
