import { PresetStyleBoard } from "@/constants/styleboardTemplate";
import { useAuthStore } from "@/store/authStore";
import { localImage } from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type PresetStyleBoardInput = {
    images: localImage[];
    roomTypeIds: string[];
    screenshotUri: string;
};
const usePresetStyleBoard = () => {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const {
        mutateAsync: createPresetStyleBoard,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async (presetStyleBoard: PresetStyleBoard) => {
            if (!token) throw new Error("No token");
            const client = createClient(token);

            const res = await client.api.visionboard.preset.$post({
                form: {
                    meta: JSON.stringify(
                        presetStyleBoard.images.map((img) => ({
                            id: img.id,
                            x: img.x,
                            y: img.y,
                            width: img.width,
                            height: img.height,
                            rotation: img.rotation,
                            zIndex: img.zIndex,
                        })),
                    ),
                    imageFiles: presetStyleBoard.images.map((img) => ({
                        uri: img.file.uri,
                        name: img.file.name,
                        type: img.file.type,
                    })) as unknown as File[],
                    screenshotFile: {
                        uri: presetStyleBoard.screenshot.uri,
                        name: `screenshot-${Date.now()}.`,
                        type: presetStyleBoard.screenshot.type,
                    },
                    title: presetStyleBoard.title,
                    colors: JSON.stringify(presetStyleBoard.colors),
                    keywords: JSON.stringify(presetStyleBoard.keywords),
                },
            });

            if (!res.ok) {
                console.error("Failed to create preset StyleBoard:", res);
                throw new Error("Failed to create preset StyleBoard");
            }
            console.log("Preset StyleBoard created successfully:");
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["visionboard"] });
        },
    });

    return { createPresetStyleBoard, isPending, isError };
};

export default usePresetStyleBoard;
