import {
    Canvas,
    ColorMatrix,
    Group,
    ImageShader,
    Rect,
    Shader,
    Skia,
    Image as SkiaImage,
    useImage,
} from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import {
    cancelAnimation,
    Easing,
    useDerivedValue,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import { DEFAULT_COLOR } from "@/store/recolouringStore";

// Maximum zoom relative to the cover scale (e.g. 5× means 5× the cover-fit zoom).
const MAX_SCALE_FACTOR = 3;

// Marching-dots outline: period in screen pixels (dot width + gap width).
const DOTS_PERIOD = 12;

type Props = {
    imageUri: string;
    maskBase64: string | null;
    // null = no color chosen yet; DEFAULT_COLOR is shown as a preview.
    color: string | null;
    width: number;
    height: number;
    // Opacity of the color overlay painted over the masked area. Defaults to 0.5.
    maskOpacity?: number;
    // When set, shows the AI-enhanced image instead of the live color overlay.
    // Cleared automatically when the user changes color or surface.
    enhancedImageUri?: string | null;
    // Controls how the image is framed on load and on double-tap reset.
    // "cover" (default): fills the canvas, image centred — user can zoom out to contain.
    // "contain": entire image visible with letterbox bars — user can only zoom in.
    initialFit?: "cover" | "contain";
    // Set to false to disable all pan/pinch/tap gestures (e.g. read-only previews).
    enableGestures?: boolean;
};

// Marching-dots outline: detects the mask boundary via neighbour sampling and
// draws alternating white/black dots that march along it.
// `scale` is bgImage-pixels-per-screen-pixel so all constants stay in screen space.
const DOTS_SKSL = `
uniform shader mask;
uniform float time;   // 0..DOTS_PERIOD screen pixels, looping
uniform float scale;  // canvas scale: screen px / bgImage px

half4 main(vec2 pos) {
    float r = 2.0 / scale;
    float c  = mask.eval(pos).r;
    float n0 = mask.eval(pos + vec2( r,  0)).r;
    float n1 = mask.eval(pos + vec2(-r,  0)).r;
    float n2 = mask.eval(pos + vec2( 0,  r)).r;
    float n3 = mask.eval(pos + vec2( 0, -r)).r;
    float n4 = mask.eval(pos + vec2( r,  r)).r;
    float n5 = mask.eval(pos + vec2(-r,  r)).r;
    float n6 = mask.eval(pos + vec2( r, -r)).r;
    float n7 = mask.eval(pos + vec2(-r, -r)).r;
    float mx = max(max(max(c, max(n0, n1)), max(n2, n3)), max(max(n4, n5), max(n6, n7)));
    float mn = min(min(min(c, min(n0, n1)), min(n2, n3)), min(min(n4, n5), min(n6, n7)));
    float edge = step(0.3, mx) * (1.0 - step(0.3, mn)) * step(0.3, c);
    float period = 12.0 / scale;
    float phase = mod(pos.x + pos.y - time / scale, period);
    float isWhite = 1.0 - step(period * 0.25, phase);
    float a = edge;
    float v = isWhite * a;
    return half4(v, v, v, a);
}`;

function hexToRgb(hex: string): [number, number, number] {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return [r, g, b];
}

export default function RecolouringCanvas({
    imageUri,
    maskBase64,
    color,
    width,
    height,
    maskOpacity = 0.7,
    enhancedImageUri,
    initialFit = "cover",
    enableGestures = true,
}: Props) {
    // useImage handles both local file:// URIs and remote https:// URLs.
    const bgImage = useImage(enhancedImageUri ?? imageUri);

    const maskImage = useMemo(() => {
        if (!maskBase64) return null;
        const data = Skia.Data.fromBase64(maskBase64);
        return Skia.Image.MakeImageFromEncoded(data);
    }, [maskBase64]);

    // prettier-ignore
    const colorMatrix = useMemo(() => {
        const [r, g, b] = hexToRgb(color ?? DEFAULT_COLOR);
        return [
            r,           0, 0, 0, 0,
            g,           0, 0, 0, 0,
            b,           0, 0, 0, 0,
            maskOpacity, 0, 0, 0, 0,
        ];
    }, [color, maskOpacity]);

    // Compile the dots RuntimeEffect once.
    const dotsEffect = useMemo(() => Skia.RuntimeEffect.Make(DOTS_SKSL), []);

    // Animates the dot offset while color === null (dots are rendered).
    // Cancelled when a color is selected so the canvas stops re-rendering at the display refresh rate.
    const dotsOffset = useSharedValue(0);
    useEffect(() => {
        if (color !== null) {
            cancelAnimation(dotsOffset);
            return;
        }
        dotsOffset.value = withRepeat(
            withTiming(DOTS_PERIOD, { duration: 400, easing: Easing.linear }),
            -1,
            false,
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [color]);

    // ------------ Zoom & pan state ------------------------------------------------
    const scale = useSharedValue(1);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);

    // Pinch snapshots: captured in onStart so focal-point math has a stable base.
    const savedScale = useSharedValue(1);
    const savedTx = useSharedValue(0);
    const savedTy = useSharedValue(0);

    // Prevents pan from fighting pinch over translateX/Y while two fingers are down.
    const isPinching = useSharedValue(false);

    // Image natural size and derived constraints — shared so worklets can read them.
    // Initialised to canvas dimensions as a safe fallback before the image loads.
    const imgW = useSharedValue(width);
    const imgH = useSharedValue(height);
    // coverScale/coverTx/coverTy: the reset target (double-tap snaps here).
    // Set to the contain transform when initialFit="contain", cover otherwise.
    const coverScale = useSharedValue(1);
    const coverTx = useSharedValue(0);
    const coverTy = useSharedValue(0);
    // containScale = min(cW/imgW, cH/imgH): scale where the full image fits inside
    // the canvas. Always the minimum zoom regardless of initialFit.
    const containScale = useSharedValue(1);
    // Upper bound for pinch zoom — always based on true cover scale × MAX_SCALE_FACTOR
    // so users can zoom past cover even when initialFit="contain".
    const maxScale = useSharedValue(1);

    const dotsUniforms = useDerivedValue(() => ({
        time: dotsOffset.value,
        scale: scale.value,
    }));

    // Canvas dimensions as plain numbers for worklet closures.
    const cW = width;
    const cH = height;

    // When the image loads (or changes), compute the initial transform and snap to it.
    useEffect(() => {
        if (!bgImage) return;
        const iw = bgImage.width();
        const ih = bgImage.height();
        const cs = Math.max(cW / iw, cH / ih); // cover
        const ct = Math.min(cW / iw, cH / ih); // contain
        const initialS = initialFit === "contain" ? ct : cs;
        const tx = (cW - iw * initialS) / 2;
        const ty = (cH - ih * initialS) / 2;

        imgW.value = iw;
        imgH.value = ih;
        coverScale.value = initialS; // reset target
        coverTx.value = tx;
        coverTy.value = ty;
        containScale.value = ct;
        maxScale.value = cs * MAX_SCALE_FACTOR;

        scale.value = initialS;
        translateX.value = tx;
        translateY.value = ty;
        savedScale.value = initialS;
        savedTx.value = tx;
        savedTy.value = ty;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bgImage]);

    // Per-axis clamping used by both pinch and pan worklets.
    // • If the image fits inside the canvas on an axis → center it (black bars, locked).
    // • If the image overflows the canvas on an axis → clamp to the edges.
    const clampX = (tx: number, s: number): number => {
        "worklet";
        const span = imgW.value * s;
        if (span <= cW) return (cW - span) / 2; // fits → center
        return Math.min(0, Math.max(cW - span, tx)); // overflows → clamp
    };
    const clampY = (ty: number, s: number): number => {
        "worklet";
        const span = imgH.value * s;
        if (span <= cH) return (cH - span) / 2; // fits → center
        return Math.min(0, Math.max(cH - span, ty)); // overflows → clamp
    };

    const pinchGesture = Gesture.Pinch()
        // onStart fires only when pinch activates with 2 fingers. onBegin fires on the
        // first touch of any gesture in a Simultaneous group — including with 1 finger on
        // Android — so setting isPinching there would block single-finger pan.
        .onStart(() => {
            isPinching.value = true;
            savedScale.value = scale.value;
            savedTx.value = translateX.value;
            savedTy.value = translateY.value;
        })
        .onUpdate((e) => {
            const mn = containScale.value;
            const mx = maxScale.value;
            const s1 = Math.min(mx, Math.max(mn, savedScale.value * e.scale));
            // Keep the focal point fixed on screen while scaling.
            // Derivation: screen_pos = image_pos * scale + translate
            // Solving for the new translate that keeps focal_screen constant:
            //   tx1 = fx - (fx - tx0) * (s1 / s0)
            const s0 = savedScale.value;
            const rawTx = e.focalX - (e.focalX - savedTx.value) * (s1 / s0);
            const rawTy = e.focalY - (e.focalY - savedTy.value) * (s1 / s0);
            scale.value = s1;
            translateX.value = clampX(rawTx, s1);
            translateY.value = clampY(rawTy, s1);
        })
        .onEnd(() => {
            isPinching.value = false;
        });

    // e.translationX/Y in RNGH accumulates from gesture start, not per-frame.
    // Tracking prevPan and subtracting gives a per-frame delta so pan resumes
    // smoothly at any point without a jump (e.g. immediately after a pinch ends).
    const prevPanX = useSharedValue(0);
    const prevPanY = useSharedValue(0);

    const panGesture = Gesture.Pan()
        .averageTouches(true)
        .onBegin(() => {
            prevPanX.value = 0;
            prevPanY.value = 0;
        })
        .onUpdate((e) => {
            const dX = e.translationX - prevPanX.value;
            const dY = e.translationY - prevPanY.value;
            // Always keep prevPan in sync — even during pinch — so the delta is
            // correct the moment isPinching turns false again.
            prevPanX.value = e.translationX;
            prevPanY.value = e.translationY;
            if (isPinching.value) return;
            const s = scale.value;
            translateX.value = clampX(translateX.value + dX, s);
            translateY.value = clampY(translateY.value + dY, s);
        });

    // Double-tap to reset to cover+centered view. Lives in a separate GestureDetector
    // (see JSX): in Gesture.Simultaneous, tap failure propagates to sibling gestures
    // on Android, blocking pan activation.
    const lastTapTs = useSharedValue(0);
    const tapGesture = Gesture.Tap().onEnd(() => {
        const now = Date.now();
        if (now - lastTapTs.value < 300) {
            scale.value = withTiming(coverScale.value);
            translateX.value = withTiming(coverTx.value);
            translateY.value = withTiming(coverTy.value);
            savedScale.value = coverScale.value;
            savedTx.value = coverTx.value;
            savedTy.value = coverTy.value;
            lastTapTs.value = 0;
        } else {
            lastTapTs.value = now;
        }
    });

    const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture);

    const transform = useDerivedValue(() => [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value },
    ]);

    return (
        // Canvas renders behind; a transparent overlay View on top owns all touch
        // handling. On Android, Skia's Canvas is backed by a SurfaceView that sits
        // in a separate window layer and consumes single-touch events before they
        // reach a GestureDetector wrapping it — the overlay bypasses that entirely.
        <View style={[styles.container, { width, height }]}>
            <Canvas style={StyleSheet.absoluteFill}>
                <Group transform={transform}>
                    {bgImage && (
                        <SkiaImage
                            image={bgImage}
                            x={0}
                            y={0}
                            width={bgImage.width()}
                            height={bgImage.height()}
                        />
                    )}
                    {/* Mask overlay: solid fill always; marching dots on top when no color chosen. */}
                    {maskImage && !enhancedImageUri && bgImage && (
                        <>
                            <SkiaImage
                                image={maskImage}
                                x={0}
                                y={0}
                                width={bgImage.width()}
                                height={bgImage.height()}
                            >
                                <ColorMatrix matrix={colorMatrix} />
                            </SkiaImage>
                            {color === null && dotsEffect && (
                                <Rect
                                    x={0}
                                    y={0}
                                    width={bgImage.width()}
                                    height={bgImage.height()}
                                >
                                    <Shader
                                        source={dotsEffect}
                                        uniforms={dotsUniforms}
                                    >
                                        <ImageShader
                                            image={maskImage}
                                            x={0}
                                            y={0}
                                            width={bgImage.width()}
                                            height={bgImage.height()}
                                            fit="fill"
                                        />
                                    </Shader>
                                </Rect>
                            )}
                        </>
                    )}
                </Group>
            </Canvas>
            {enableGestures && (
                <GestureDetector gesture={composedGesture}>
                    {/* Separate detector: isolates tap failure from pan/pinch on Android. */}
                    <GestureDetector gesture={tapGesture}>
                        {/* collapsable={false} prevents Android from removing this empty
                            view during layout optimisation, which would break gesture detection. */}
                        <View
                            style={StyleSheet.absoluteFill}
                            collapsable={false}
                        />
                    </GestureDetector>
                </GestureDetector>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: "hidden",
    },
});
