import {
    Canvas,
    ColorMatrix,
    Skia,
    Image as SkiaImage,
    useImage,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { DEFAULT_COLOR } from "@/store/recolouringStore";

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
};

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
    maskOpacity = 0.5,
    enhancedImageUri,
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
        // Alpha row: A_out = maskOpacity × R_in. The mask is greyscale so R
        // encodes the mask shape; multiplying by maskOpacity controls transparency.
        return [
            r,           0, 0, 0, 0,
            g,           0, 0, 0, 0,
            b,           0, 0, 0, 0,
            maskOpacity, 0, 0, 0, 0,
        ];
    }, [color, maskOpacity]); // color null → falls back to DEFAULT_COLOR

    return (
        <View style={[styles.container, { width, height }]}>
            <Canvas style={{ width, height }}>
                {bgImage && (
                    <SkiaImage
                        image={bgImage}
                        x={0}
                        y={0}
                        width={width}
                        height={height}
                        fit="cover"
                    />
                )}
                {/* Mask overlay is only shown when viewing the original image, not the enhanced one. */}
                {maskImage && !enhancedImageUri && (
                    <SkiaImage
                        image={maskImage}
                        x={0}
                        y={0}
                        width={width}
                        height={height}
                        fit="cover"
                    >
                        <ColorMatrix matrix={colorMatrix} />
                    </SkiaImage>
                )}
            </Canvas>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: "hidden",
        borderRadius: 16,
    },
});
