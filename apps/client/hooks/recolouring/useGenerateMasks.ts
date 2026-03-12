import { useAuthStore } from "@/store/authStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import createClient from "@/utils/honoClient";
import { useMutation } from "@tanstack/react-query";

export function useGenerateMasks() {
    const token = useAuthStore((state) => state.token);
    const setMasks = useRecolouringStore((state) => state.setMasks);
    const setIsMaskPending = useRecolouringStore(
        (state) => state.setIsMasksPending,
    );
    const setIsMaskError = useRecolouringStore((state) => state.setIsMaskError);

    const {
        mutate: generateMasks,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async ({
            uri,
            mimeType,
        }: {
            uri: string;
            mimeType: string;
        }) => {
            const client = createClient(token ?? "");
            const extension = mimeType.split("/")[1];
            const res = await client.api.recolouring["generate-masks"].$post({
                form: {
                    file: {
                        uri,
                        type: mimeType,
                        name: `image.${extension}`,
                    } as unknown as File,
                },
            });

            if (!res.ok) {
                throw new Error("[Image Recolouring] Failed to generate masks");
            }

            return res.json();
        },
        onMutate: () => {
            setIsMaskPending(true);
            setIsMaskError(false);
        },
        onSuccess: (data) => {
            // imageUri is null when the session has been reset — skip stale results.
            if (!useRecolouringStore.getState().imageUri) return;
            setMasks(data.masks);
            setIsMaskPending(false);
        },

        onError: () => {
            // imageUri is null when the session has been reset — skip stale results.
            if (!useRecolouringStore.getState().imageUri) return;
            setIsMaskPending(false);
            setIsMaskError(true);
        },
    });

    return { generateMasks, isPending, isError };
}
