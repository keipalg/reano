import { useRef, useCallback } from "react";
import { View } from "react-native";
import { useSpotlightStore } from "@/store/spotlightStore";
import type {
    ExtraFunctions,
    SpotlightOptions,
    TooltipContent,
} from "@/store/spotlightStore";

export function useSpotlightTarget(
    content: TooltipContent | string,
    options?: SpotlightOptions & ExtraFunctions,
) {
    const ref = useRef<View>(null);
    const show = useSpotlightStore((state) => state.show);
    const hide = useSpotlightStore((state) => state.hide);

    const text = typeof content === "string" ? content : content.text;
    const title = typeof content === "string" ? undefined : content.title;

    const trigger = useCallback(async () => {
        if (options?.beforeShow) await options.beforeShow();
        ref.current?.measureInWindow((x, y, width, height) => {
            show({ x, y, width, height }, { text, title }, options);
        });
        if (options?.afterShow) await options?.afterShow?.();
    }, [text, title, options, show]);

    const dismiss = useCallback(async () => {
        if (options?.beforeHide) await options?.beforeHide?.();
        hide();
        if (options?.afterHide) await options?.afterHide?.();
    }, [hide, options]);

    return { ref, trigger, dismiss };
}
