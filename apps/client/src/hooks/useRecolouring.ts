import { useMutation } from "@tanstack/react-query";
import { generateMasks, suggestColors } from "../api/recolouringApi";
import { useRecolouringStore } from "../store/recolouringStore";
import { use } from "react";

export function useGenerateMasks() {
    const imageUri = useRecolouringStore((state) => state.imageUri);
    const activeArea = useRecolouringStore((state) => state.activeArea);
    const selectedColor = useRecolouringStore((state) => state.selectedColor);
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setActiveArea = useRecolouringStore((state) => state.setActiveArea);
    const setSelectedColor = useRecolouringStore(
        (state) => state.setSelectedColor,
    );
    const reset = useRecolouringStore((state) => state.reset);

    const maskMutation = useMutation({
        mutationFn: (uri: string) => generateMasks(uri),
    });

    const colorsMutation = useMutation({
        mutationFn: (uri: string) => suggestColors(uri),
    });

    const actievMask =
        activeArea === "wall"
            ? (maskMutation.data?.masks.wall ?? null)
            : (maskMutation.data?.masks.floor ?? null);

    return {
        // state
        imageUri,
        activeArea,
        selectedColor,
        actievMask,
        suggestedColors: colorsMutation.data?.colors ?? [],
        // actions
        setImageUri,
        setActiveArea,
        setSelectedColor,
        reset,
        // async triggers
        generateMasks: maskMutation.mutate,
        suggestColors: colorsMutation.mutate,
        // async status
        isMaskLoading: maskMutation.isPending,
        isMaskError: maskMutation.isError,
        isColorsLoading: colorsMutation.isPending,
    };
}
