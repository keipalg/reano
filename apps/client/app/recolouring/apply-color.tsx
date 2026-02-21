import BackButton from "@/components/common/button/BackButton";
import ColorPickerModal from "@/components/common/colorpicker/ColorPickerModal";
import RecolouringCanvas from "@/components/recolouring/RecolouringCanvas";
import RecolouringColorBar from "@/components/recolouring/RecolouringColorBar";
import RecolouringToolbar from "@/components/recolouring/RecolouringToolbar";
import { useEnhanceImage } from "@/hooks/recolouring/useEnhanceImage";
import { useRecolouringStore } from "@/store/recolouringStore";
import { useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ApplyScreen() {
    const { width, height } = useWindowDimensions();
    const { bottom } = useSafeAreaInsets();
    // TODO: when isPreviewMode is true, hide BackButton, RecolouringColorBar,
    // and the wand buttons in RecolouringToolbar.
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);

    // TODO: use isError to show an error state when polishing fails.
    const { enhanceImage, isPending: isEnhancePending } = useEnhanceImage();

    const imageUri = useRecolouringStore((state) => state.imageUri);
    const imageMimeType = useRecolouringStore((state) => state.imageMimeType);
    const isSuggestColorsPending = useRecolouringStore(
        (state) => state.isSuggestColorsPending,
    );
    const masks = useRecolouringStore((state) => state.masks);
    const selectedSurface = useRecolouringStore(
        (state) => state.selectedSurface,
    );
    const selectedColor = useRecolouringStore((state) => state.selectedColor);
    const enhancedImages = useRecolouringStore((state) => state.enhancedImages);
    const setSelectedColor = useRecolouringStore(
        (state) => state.setSelectedColor,
    );
    const recentColors = useRecolouringStore((state) => state.recentColors);
    const setRecentColors = useRecolouringStore(
        (state) => state.setRecentColors,
    );

    // Saves the colour at the moment the picker opens so we can restore it on cancel.
    const colorBeforePickerRef = useRef(selectedColor);

    // Height of the ColorBar from the bottom of the screen:
    // wrapper paddingBottom (bottom) + bar marginBottom (8) + bar height (64) + gap (16)
    const colorBarHeight = bottom + 88;

    const activeMask = selectedSurface
        ? (masks?.[selectedSurface] ?? null)
        : null;

    const enhancedImageUri = selectedSurface
        ? (enhancedImages[`${selectedColor}_${selectedSurface}`] ?? null)
        : null;

    return (
        <View style={styles.screen}>
            {/* Full-screen canvas */}
            {imageUri && (
                <RecolouringCanvas
                    imageUri={imageUri}
                    maskBase64={activeMask}
                    color={selectedColor}
                    width={width}
                    height={height}
                    maskOpacity={0.85}
                    enhancedImageUri={enhancedImageUri}
                />
            )}

            {/* Back button — top left */}
            <BackButton />

            {/* Icon buttons — top right */}
            <RecolouringToolbar
                isPreviewMode={isPreviewMode}
                onTogglePreview={() => setIsPreviewMode((prev) => !prev)}
                isEnhancePending={isEnhancePending}
                onPolish={() => {
                    if (!imageUri || !imageMimeType || !selectedSurface) return;
                    enhanceImage({
                        uri: imageUri,
                        mimeType: imageMimeType,
                        colorHex: selectedColor,
                        area: selectedSurface,
                    });
                }}
            />

            {/*
             * ColorPickerModal renders before ColorBar in JSX so that ColorBar
             * (rendered after) appears on top of the picker's backdrop.
             */}
            <ColorPickerModal
                visible={pickerVisible}
                initialColor={colorBeforePickerRef.current}
                sheetStyle={{ bottom: colorBarHeight }}
                onColorChange={(hex) => setSelectedColor(hex)}
                onConfirm={(hex) => {
                    const without = recentColors.filter((c) => c !== hex);
                    setRecentColors([hex, ...without].slice(0, 5));
                    setPickerVisible(false);
                }}
                onDismiss={() => {
                    setSelectedColor(colorBeforePickerRef.current);
                    setPickerVisible(false);
                }}
            />

            {/* Floating color bar — bottom, rendered last so it's always on top */}
            <RecolouringColorBar
                isPending={isSuggestColorsPending}
                onOpenPicker={() => {
                    colorBeforePickerRef.current = selectedColor;
                    setPickerVisible(true);
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        // Black background to prevent white flashes during image loading and mask processing.
        backgroundColor: "#000",
    },
});
