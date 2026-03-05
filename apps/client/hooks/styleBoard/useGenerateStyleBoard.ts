import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnalysisType } from "../../../server/src/features/visionboard/vbValidation";

type RegenerateInput = {
    id: string;
    type: AnalysisType;
    screenshotUri: string;
};

export type RegenerateResult = {
    title?: string;
    colors?: {
        dominant: string;
        hexCode: string;
    }[];
    keywords?: string[];
};

const useRegenerateStyleBoard = () => {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const {
        mutateAsync: regenerateStyleBoard,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async ({
            id,
            type,
            screenshotUri,
        }: RegenerateInput): Promise<RegenerateResult> => {
            if (!token) throw new Error("No auth token found");

            const client = createClient(token);
            const res = await client.api.visionboard[id].analysis[type].$post({
                form: {
                    screenshotFile: {
                        uri: screenshotUri,
                        name: `screenshot-${Date.now()}.png`,
                        type: "image/png",
                    },
                },
            });

            if (!res.ok) {
                throw new Error(
                    `Failed to regenerate style board analysis: ${res.statusText}`,
                );
            }
            const data: RegenerateResult = await res.json();
            console.log("Parsed analysis result:", data);
            return data;
        },
    });

    return {
        regenerateStyleBoard,
        isPending,
        isError,
    };
};

export default useRegenerateStyleBoard;
