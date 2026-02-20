import {
    Canvas,
    ColorMatrix,
    Image as SkiaImage,
    Skia,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";

type Props = {
    imageUri: string;
    maskBase64: string | null;
    width: number;
    height: number;
};

const HIGHLIGHT = { r: 0.27, g: 0.51, b: 0.96 }; // blue-ish tint

export default function RecolouringCanvas({
    imageUri,
    maskBase64,
    width,
    height,
}: Props) {
    const maskImage = useMemo(() => {
        if (!maskBase64) return null;
        const data = Skia.Data.fromBase64(maskBase64);
        return Skia.Image.MakeImageFromEncoded(data);
    }, [maskBase64]);

    // Adding ignore here for readabilty
    // prettier-ignore
    const colorMatrix = useMemo(() => [
        HIGHLIGHT.r, 0, 0, 0, 0,
        HIGHLIGHT.g, 0, 0, 0, 0,
        HIGHLIGHT.b, 0, 0, 0, 0,
        1,           0, 0, 0, 0,
    ], []);

    return (
        <View style={[styles.container, { width, height }]}>
            <Image
                source={{ uri: imageUri }}
                style={{ width, height }}
                resizeMode="cover"
            />
            {maskImage && (
                <Canvas opaque={false} style={StyleSheet.absoluteFill}>
                    <SkiaImage
                        image={maskImage}
                        x={0}
                        y={0}
                        width={width}
                        height={height}
                        fit="cover"
                        opacity={0.5}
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
        borderRadius: 16,
    },
});
