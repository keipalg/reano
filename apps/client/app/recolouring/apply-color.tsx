import ColorPickerModal from "@/components/common/colorpicker/ColorPickerModal";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import PalettePickerSheet from "@/components/recolouring/PalettePickerSheet";
import RecolouringCanvas from "@/components/recolouring/RecolouringCanvas";
import RecolouringColorBar from "@/components/recolouring/RecolouringColorBar";
import RecolouringToolbar from "@/components/recolouring/RecolouringToolbar";
import { useEnhanceImage } from "@/hooks/recolouring/useEnhanceImage";
import { useSaveRecolouredImage } from "@/hooks/recolouring/useSaveRecolouredImage";
import { DEFAULT_COLOR, useRecolouringStore } from "@/store/recolouringStore";
import { Ionicons } from "@expo/vector-icons";
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
    StyleSheet,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ApplyScreen() {
    const router = useRouter();
    const { top, bottom } = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [exitModalVisible, setExitModalVisible] = useState(false);

    // TODO: use isError to show an error state when polishing fails.
    const { enhanceImage, isPending: isEnhancePending } = useEnhanceImage();
    // TODO: use isError to show an error state when saving fails.
    const { saveRecolouredImage, isPending: isSavePending } =
        useSaveRecolouredImage();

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
    const addManualColor = useRecolouringStore((state) => state.addManualColor);

    const paletteSheetRef = useRef<GorhomBottomSheet>(null);

    // Saves the colour at the moment the picker opens to be able to restore it on cancel.
    // Falls back to DEFAULT_COLOR when no colour has been chosen yet.
    const colorBeforePickerRef = useRef(selectedColor ?? DEFAULT_COLOR);

    // Height of the ColorBar from the bottom of the content area:
    // bottomInset + bar marginBottom (8) + bar height (64) + gap (16)
    const colorBarHeight = bottom + 88;

    const activeMask = selectedSurface
        ? (masks?.[selectedSurface] ?? null)
        : null;

    // Create a const to hold selectedColor because it cannot change after assignment,
    // so that TypeScript can narrow string | null → string inside onPolish and onSave
    // closures, otherwise it raises a type error.
    const color = selectedColor;

    const enhancedEntry =
        color && selectedSurface
            ? (enhancedImages[`${color}_${selectedSurface}`] ?? null)
            : null;
    const enhancedImageUri = enhancedEntry?.url ?? null;
    const enhancedTempPath = enhancedEntry?.tempPath ?? null;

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

            {!isPreviewMode && (
                <TouchableOpacity
                    style={[styles.backButton, { top: top + 16 }]}
                    onPress={() => setExitModalVisible(true)}
                >
                    <Ionicons name="chevron-back" size={24} color="#fff" />
                </TouchableOpacity>
            )}

            <ConfirmationModal
                showModal={exitModalVisible}
                setShowModal={setExitModalVisible}
                title="Reselect your image?"
                cancelLabel="Cancel"
                confirmLabel="Confirm"
                onConfirm={() => router.navigate("/recolouring")}
            />

            {/* Icon buttons — top right */}
            <RecolouringToolbar
                isPreviewMode={isPreviewMode}
                onTogglePreview={() => {
                    if (!isPreviewMode) {
                        // Close any open overlays before entering preview.
                        setPickerVisible(false);
                        paletteSheetRef.current?.close();
                    }
                    setIsPreviewMode((prev) => !prev);
                }}
                isEnhancePending={isEnhancePending}
                isSavePending={isSavePending}
                onPolish={
                    color
                        ? () => {
                              if (
                                  !imageUri ||
                                  !imageMimeType ||
                                  !selectedSurface
                              )
                                  return;
                              enhanceImage({
                                  uri: imageUri,
                                  mimeType: imageMimeType,
                                  colorHex: color,
                                  area: selectedSurface,
                              });
                          }
                        : undefined
                }
                onSave={
                    color
                        ? () => {
                              if (!imageUri || !selectedSurface) return;
                              saveRecolouredImage({
                                  enhancedTempPath,
                                  imageUri,
                                  maskBase64: activeMask,
                                  colorHex: color,
                                  area: selectedSurface,
                                  maskOpacity: 0.85,
                              });
                          }
                        : undefined
                }
            />

            {!isPreviewMode && (
                <>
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
                            const without = recentColors.filter(
                                (c) => c !== hex,
                            );
                            setRecentColors([hex, ...without].slice(0, 5));
                            addManualColor(hex);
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
                        bottomInset={bottom}
                        onOpenPicker={() => {
                            colorBeforePickerRef.current =
                                selectedColor ?? DEFAULT_COLOR;
                            setPickerVisible(true);
                        }}
                        onOpenPalette={() =>
                            paletteSheetRef.current?.snapToIndex(0)
                        }
                    />

                    <PalettePickerSheet ref={paletteSheetRef} />
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        // Black background to prevent white flashes during image loading and mask processing.
        backgroundColor: "#000",
    },
    backButton: {
        position: "absolute",
        left: 16,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.4)",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
    },
});
