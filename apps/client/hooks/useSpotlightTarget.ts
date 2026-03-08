import { useRef, useCallback } from "react";
import { View } from "react-native";
import { useSpotlightStore } from "@/store/spotlightStore";
import type {
    ExtraFunctions,
    SpotlightOptions,
    SpotlightMeasurements,
    TooltipContent,
} from "@/store/spotlightStore";

export function useSpotlightTarget(
    content: TooltipContent | string,
    options?: SpotlightOptions & ExtraFunctions,
) {
    // ref — primary target: drives tooltip position (above/below/left/right) and the main cutout.
    const ref = useRef<View>(null);
    // secondaryRef — optional extra cutout only; does not affect tooltip placement.
    const secondaryRef = useRef<View>(null);
    const show = useSpotlightStore((state) => state.show);
    const hide = useSpotlightStore((state) => state.hide);

    // Keep a ref to options so trigger/dismiss are stable even when the caller
    // passes an inline object literal (new reference every render).
    const optionsRef = useRef(options);
    optionsRef.current = options;

    const text = typeof content === "string" ? content : content.text;
    const title = typeof content === "string" ? undefined : content.title;

    const trigger = useCallback(async () => {
        const opts = optionsRef.current;
        if (opts?.beforeShow) await opts.beforeShow();
        ref.current?.measureInWindow((x, y, width, height) => {
            const primary: SpotlightMeasurements = { x, y, width, height };
            if (secondaryRef.current) {
                secondaryRef.current.measureInWindow((sx, sy, sw, sh) => {
                    show(primary, { text, title }, opts, {
                        x: sx,
                        y: sy,
                        width: sw,
                        height: sh,
                    });
                });
            } else {
                show(primary, { text, title }, opts);
            }
        });
        if (opts?.afterShow) await opts?.afterShow?.();
    }, [text, title, show]);

    const dismiss = useCallback(async () => {
        const opts = optionsRef.current;
        if (opts?.beforeHide) await opts?.beforeHide?.();
        hide();
        if (opts?.afterHide) await opts?.afterHide?.();
    }, [hide]);

    return { ref, secondaryRef, trigger, dismiss };
}
