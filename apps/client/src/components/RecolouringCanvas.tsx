import {
    Canvas,
    useImage,
    Image as SkiaImage,
    ColorMatrix,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet, View, Image as RNImage } from "react-native";

type Props = {
    imageUri: string;
    maskUrl: string | null;
    color: string;
    width: number;
    height: number;
};

/** Parse a "#rrggbb" hex string into [r, g, b] in 0–1 range. */
function hexToRgb(hex: string): [number, number, number] {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return [r, g, b];
}

export default function RecolouringCanvas({
    imageUri,
    maskUrl,
    color,
    width,
    height,
}: Props) {
    const maskDataUri = maskUrl ? `data:image/png;base64,${maskUrl}` : null;
    const maskImage = useImage(maskDataUri);

    /**
     * Single-pass color matrix (direct child of SkiaImage — applied before draw):
     *   - Mask is white-on-black: white = selected area, black = background
     *   - R_in encodes "is this the selected area?" (1 = yes, 0 = no)
     *   - R_out = r * R_in  → tint red channel
     *   - G_out = g * R_in  → tint green channel
     *   - B_out = b * R_in  → tint blue channel
     *   - A_out = R_in      → white → fully opaque, black → fully transparent
     *
     * Result: white mask pixels → solid chosen color, black pixels → transparent.
     * The opacity={0.7} prop on SkiaImage lets the original photo show through.
     */
    // prettier-ignore
    const colorMatrix = useMemo(() => {
        const [r, g, b] = hexToRgb(color);
        return [
            r, 0, 0, 0, 0,   // R out = r * R_in
            g, 0, 0, 0, 0,   // G out = g * R_in
            b, 0, 0, 0, 0,   // B out = b * R_in
            1, 0, 0, 0, 0,   // A out = R_in  (white→opaque, black→transparent)
        ];
    }, [color]);

    return (
        <View style={[styles.container, { width, height }]}>
            {/* Original photo — RN Image handles file:// URIs reliably */}
            <RNImage
                source={{ uri: imageUri }}
                style={{ width, height }}
                resizeMode="cover"
            />

            {/* Skia canvas sits on top with transparent background, draws only the colored mask */}
            {maskImage && (
                <Canvas opaque={false} style={StyleSheet.absoluteFill}>
                    <SkiaImage
                        image={maskImage}
                        x={0}
                        y={0}
                        width={width}
                        height={height}
                        fit="cover"
                        opacity={0.7}
                    >
                        <ColorMatrix matrix={colorMatrix} />
                    </SkiaImage>
                </Canvas>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: "hidden",
        borderRadius: 12,
    },
});
