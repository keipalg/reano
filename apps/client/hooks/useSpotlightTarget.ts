import { useRef, useCallback } from "react";
import { View } from "react-native";
import { useSpotlightStore } from "@/store/spotlightStore";
import type { SpotlightOptions, TooltipContent } from "@/store/spotlightStore";

export function useSpotlightTarget(
    content: TooltipContent | string,
    options?: SpotlightOptions,
) {
    const ref = useRef<View>(null);
    const show = useSpotlightStore((state) => state.show);

    const text = typeof content === "string" ? content : content.text;
    const title = typeof content === "string" ? undefined : content.title;

    const trigger = useCallback(() => {
        ref.current?.measureInWindow((x, y, width, height) => {
            show({ x, y, width, height }, { text, title }, options);
        });
    }, [text, title, options, show]);

    return { ref, trigger };
}
