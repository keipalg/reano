import { useAuthStore } from "@/store/authStore";
import { useRecolouringStore } from "@/store/recolouringStore";
import createClient from "@/utils/honoClient";
import { useMutation } from "@tanstack/react-query";

export function useSuggestColors() {
    const token = useAuthStore((state) => state.token);
    const applyColorSuggestions = useRecolouringStore(
        (state) => state.applyColorSuggestions,
    );
    const setIsSuggestColorsPending = useRecolouringStore(
        (state) => state.setIsSuggestColorsPending,
    );

    const { mutate: suggestColors, isError } = useMutation({
        mutationFn: async ({
            uri,
            mimeType,
        }: {
            uri: string;
            mimeType: string;
        }) => {
            const client = createClient(token ?? "");
            const extension = mimeType.split("/")[1];
            const res = await client.api.recolouring["suggest-colors"].$post({
                form: {
                    file: {
                        uri,
                        type: mimeType,
                        name: `image.${extension}`,
                    } as unknown as File,
                },
            });

            if (!res.ok) {
                throw new Error("[Image Recolouring] Failed to suggest colors");
            }

            return res.json();
        },
        onMutate: () => setIsSuggestColorsPending(true),
        onSuccess: (data) => {
            // imageUri is null when the session has been reset — skip stale results.
            if (!useRecolouringStore.getState().imageUri) return;
            applyColorSuggestions(data.colors);
        },
        onError: () => setIsSuggestColorsPending(false),
    });

    return { suggestColors, isError };
}
