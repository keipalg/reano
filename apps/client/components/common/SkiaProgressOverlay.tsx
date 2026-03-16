import { Canvas, Group, Path, Skia } from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
    Easing,
    cancelAnimation,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";

// The "R" path from ReanoLogo — viewBox 0 0 108 113
const R_PATH_SVG =
    "M76.4219 68.8878C79.238 67.9825 82.0616 66.8547 84.8556 65.5191C89.732 63.1818 93.8302 59.6869 97.054 55.1458C100.359 50.486 102.034 44.2829 102.034 36.7293C102.034 25.5324 98.0248 16.4725 90.1099 9.80189C82.3877 3.30192 72.0049 0 59.2507 0H55.3154V18.7653H57.6721C65.0831 18.7653 71.0341 20.4645 75.3695 23.811C79.4678 26.9793 81.4613 31.2013 81.4613 36.7293C81.4613 41.1739 80.3497 44.4684 78.0597 46.7983C75.5326 49.373 72.5015 51.1093 68.7886 52.111C64.8163 53.187 60.8366 53.736 56.9755 53.736H0V113H20.5728V72.5014H55.1969L83.2251 113H108L76.4219 68.8878Z";

// -- Logo sizing ---------------------------------------------------------------
const VB_W = 108;
const VB_H = 113;
const LOGO_H = 130;
const LOGO_W = (VB_W / VB_H) * LOGO_H; // ≈ 124
const SCALE = LOGO_H / VB_H; // ≈ 1.15
const STROKE_PX = 2.5; // stroke width in screen pixels (after scaling)
const STROKE_W = STROKE_PX / SCALE; // stroke width in path coordinates
// The R path touches x=0 and y=0, so half the stroke bleeds outside the canvas.
const PAD = Math.ceil(STROKE_PX / 2) + 1;
const CANVAS_W = LOGO_W + PAD * 2;
const CANVAS_H = LOGO_H + PAD * 2;

// -- Progress bar --------------------------------------------------------------
const BAR_W = 200;
// The bar animates to this target while the operation is in-flight, then
// snaps to 1.0 when the operation completes.
const PROGRESS_FILL_TARGET = 0.9;
const PROGRESS_COMPLETE = 1.0;

// -- Animation timing ----------------------------------------------------------
const TRACE_CYCLE_MS = 1800; // one forward-then-reverse pass of the R outline
const COMPLETION_ANIM_MS = 400; // bar snap to 100% on completion
const HIDE_DELAY_MS = COMPLETION_ANIM_MS + 20; // unmount slightly after anim ends

// -- Defaults ------------------------------------------------------------------
const DEFAULT_FILL_DURATION_MS = 15_000; // suitable for mask generation (~7–12 s)

// -- Visual --------------------------------------------------------------------
const GHOST_OPACITY = 0.07; // faint R silhouette always visible behind the stroke

/**
 * Full-screen loading overlay with the Reano R logo animation and a progress bar.
 * Renders on top of everything and blocks interaction while visible.
 *
 * Usage:
 *   1. Import: import SkiaProgressOverlay from "@/components/common/SkiaProgressOverlay";
 *   2. Place at the end of your root <View>, outside any scroll/safe-area containers.
 *   3. Pass a boolean loading flag and a label string:
 *        <SkiaProgressOverlay visible={isPending} label="Detecting surfaces..." />
 *   4. For long operations (>20s) pass fillDuration in ms so the bar doesn't stall early.
 *      The bar animates to ~90% over fillDuration, then snaps to 100% when visible turns false.
 *      Rule of thumb: set fillDuration to roughly the p75 completion time of the operation.
 *        // Enhance image typically takes 30–45 s — use 40 s so the bar stays moving
 *        <SkiaProgressOverlay visible={isEnhancePending} label="Enhancing image..." fillDuration={40000} />
 */
type Props = {
    visible: boolean;
    label?: string;
    /**
     * Milliseconds to animate the bar from 0% to PROGRESS_FILL_TARGET (85%).
     * The bar holds there until the operation completes, then snaps to 100%.
     * Defaults to DEFAULT_FILL_DURATION_MS (10 s). Pass a larger value for
     * operations expected to take longer (e.g. 35000 for enhance image).
     */
    fillDuration?: number;
};

export default function SkiaProgressOverlay({
    visible,
    label = "Loading...",
    fillDuration = DEFAULT_FILL_DURATION_MS,
}: Props) {
    const [isShowing, setIsShowing] = useState(false);
    // Ref so the completion effect can read the latest isShowing without
    // adding it as a dep (which would cause the effect to re-run on show).
    const isShowingRef = useRef(false);
    isShowingRef.current = isShowing;

    const traceEnd = useSharedValue(0);
    const progress = useSharedValue(0);

    const hideOverlay = useCallback(() => setIsShowing(false), []);

    // -- Effect 1: start fill animation AFTER the overlay is mounted -----------
    // By reacting to isShowing (not visible), the Animated.View is guaranteed
    // to be in the tree before withTiming starts, avoiding the Android race
    // where the view subscribes to progress mid-animation and stays stuck at 0.
    useEffect(() => {
        if (!isShowing) return;
        cancelAnimation(progress);
        cancelAnimation(traceEnd);
        progress.value = 0;
        traceEnd.value = 0;
        // Phase 1: 0 → FILL_TARGET over fillDuration (fast start, decelerates).
        // withTiming holds the final value once done — bar stays at FILL_TARGET.
        progress.value = withTiming(PROGRESS_FILL_TARGET, {
            duration: fillDuration,
            easing: Easing.out(Easing.quad),
        });
        // R outline traces forward then reverses, looping throughout
        traceEnd.value = withRepeat(
            withTiming(1, {
                duration: TRACE_CYCLE_MS,
                easing: Easing.inOut(Easing.quad),
            }),
            -1,
            true,
        );
    }, [isShowing, fillDuration, progress, traceEnd]);

    // -- Effect 2: show / complete ---------------------------------------------
    const completionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => {
        if (visible) {
            setIsShowing(true);
            return;
        }
        // visible flipped to false — if overlay is up, play the completion animation
        if (!isShowingRef.current) return;
        // Snap bar to 100% — leave the R trace animation running so it doesn't
        // visibly jump when cancelled mid-stroke. The overlay hides shortly after.
        cancelAnimation(progress);
        progress.value = withTiming(PROGRESS_COMPLETE, {
            duration: COMPLETION_ANIM_MS,
            easing: Easing.out(Easing.quad),
        });
        completionTimer.current = setTimeout(hideOverlay, HIDE_DELAY_MS);
        return () => {
            if (completionTimer.current) clearTimeout(completionTimer.current);
        };
    }, [visible, hideOverlay, progress]);

    const barStyle = useAnimatedStyle(() => ({
        width: progress.value * BAR_W,
    }));

    const rPath = useMemo(() => Skia.Path.MakeFromSVGString(R_PATH_SVG)!, []);

    if (!isShowing) return null;

    return (
        <View className="absolute inset-0 bg-black/75 items-center justify-center z-20">
            {/* Skia canvas: ghost fill + animated tracing stroke */}
            <Canvas style={{ width: CANVAS_W, height: CANVAS_H }}>
                <Group
                    transform={[
                        { translateX: PAD },
                        { translateY: PAD },
                        { scale: SCALE },
                    ]}
                >
                    {/* Faint ghost so the R shape is always readable */}
                    <Path
                        path={rPath}
                        color="#F4F4F4"
                        opacity={GHOST_OPACITY}
                    />
                    {/* Stroke that traces the R outline */}
                    <Path
                        path={rPath}
                        style="stroke"
                        strokeWidth={STROKE_W}
                        color="white"
                        start={0}
                        end={traceEnd}
                    />
                </Group>
            </Canvas>

            <Text className="font-body text-reano-body-secondary text-reano-neutral-0 mt-5">
                {label}
            </Text>

            {/* Fill bar: 0 → FILL_TARGET (simulated), holds, then → 100% on complete */}
            <View
                className="bg-reano-neutral-20/20 rounded-sm mt-[14px] overflow-hidden"
                style={{ width: BAR_W, height: 3 }}
            >
                <Animated.View
                    className="h-full bg-reano-neutral-0 rounded-sm"
                    style={barStyle}
                />
            </View>
        </View>
    );
}
