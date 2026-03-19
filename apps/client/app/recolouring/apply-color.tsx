import BackButton from "@/components/common/button/BackButton";
import InfoIcon from "@/components/common/InfoIcon";
import ColorPickerModal from "@/components/common/colorpicker/ColorPickerModal";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import SkiaProgressOverlay from "@/components/common/SkiaProgressOverlay";
import PalettePickerSheet from "@/components/recolouring/PalettePickerSheet";
import RecolouringCanvas from "@/components/recolouring/RecolouringCanvas";
import RecolouringColorBar from "@/components/recolouring/RecolouringColorBar";
import RecolouringToolbar from "@/components/recolouring/RecolouringToolbar";
import { useEnhanceImage } from "@/hooks/recolouring/useEnhanceImage";
import { useSaveRecolouredImage } from "@/hooks/recolouring/useSaveRecolouredImage";
import { useSpotlightTarget } from "@/hooks/useSpotlightTarget";
import { DEFAULT_COLOR, useRecolouringStore } from "@/store/recolouringStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useToastStore } from "@/store/toastStore";
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ApplyScreen() {
    const router = useRouter();
    const { bottom, top } = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);
    const [exitModalVisible, setExitModalVisible] = useState(false);
    const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
    const [saveModalVisible, setSaveModalVisible] = useState(false);
    const [polishSaveModalVisible, setPolishSaveModalVisible] = useState(false);
    const hasSeenRecolouringTip = useOnboardingStore(
        (s) => s.hasSeenRecolouringTip,
    );
    const markRecolouringTipSeen = useOnboardingStore(
        (s) => s.markRecolouringTipSeen,
    );
    const [isOnboarding, setIsOnboarding] = useState(!hasSeenRecolouringTip);
    const [isPolishStep, setIsPolishStep] = useState(false);

    const showToast = useToastStore((state) => state.show);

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
    const reset = useRecolouringStore((state) => state.reset);

    useFocusEffect(
        useCallback(() => {
            return () => {
                reset();
            };
        }, [reset]),
    );

    // Polish tip (4th and final step): button (primary) + label pill (secondary) spotlighted separately.
    const {
        ref: polishButtonRef,
        secondaryRef: polishLabelRef,
        trigger: showPolishTip,
    } = useSpotlightTarget(
        "Pick your colour, then tap Polish Image \nto transform your preview into a \nclearer visualization.",
        {
            tooltipPosition: "below",
            tooltipWidth: 310,
            borderRadius: 100,
            secondaryBorderRadius: 2,
            spotlightPadding: 0,
            afterHide: () => {
                setIsPolishStep(false);
                markRecolouringTipSeen();
                setIsOnboarding(false);
            },
        },
    );

    // Palette tip (3rd step): just the palette button spotlighted.
    const { ref: paletteButtonRef, trigger: showPaletteTip } =
        useSpotlightTarget(
            "Select the preferred palette\nfrom your style board",
            {
                tooltipPosition: "above",
                tooltipWidth: 256,
                borderRadius: 4,
                spotlightPadding: 2,
                tooltipOffset: 10,
                afterHide: () => {
                    setIsPolishStep(true);
                    showPolishTip();
                },
            },
        );

    // Picker tip (2nd step): primary ref on the color picker sheet (drives tooltip "above" position),
    // secondary ref on the + button (adds a second cutout to the spotlight).
    const {
        ref: pickerSheetRef,
        secondaryRef: addButtonRef,
        trigger: showPickerTip,
    } = useSpotlightTarget("Manually add colour\nusing the colour picker", {
        tooltipPosition: "above",
        tooltipWidth: 256,
        borderRadius: 20,
        spotlightPadding: 0,
        afterHide: () => {
            setPickerVisible(false);
            showPaletteTip();
        },
    });

    // Color bar tip (1st step).
    const { ref: colorBarRef, trigger: showColorBarTip } = useSpotlightTarget(
        "Select the colour suggested\nbased on your image/style",
        {
            tooltipPosition: "above",
            tooltipWidth: 256,
            borderRadius: 12,
            spotlightPadding: 0,
            afterHide: () => {
                setPickerVisible(true);
                showPickerTip();
            },
        },
    );

    useEffect(() => {
        if (hasSeenRecolouringTip) return;
        const timer = setTimeout(() => {
            showColorBarTip();
        }, 500);
        return () => clearTimeout(timer);
    }, [hasSeenRecolouringTip, showColorBarTip]);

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

    const isCurrentSaved =
        color && selectedSurface
            ? savedKeys.has(`${color}_${selectedSurface}`)
            : false;

    const enhancedEntry =
        color && selectedSurface
            ? (enhancedImages[`${color}_${selectedSurface}`] ?? null)
            : null;
    const enhancedImageUri = enhancedEntry?.url ?? null;
    const enhancedTempPath = enhancedEntry?.tempPath ?? null;

    return (
        <View className="flex-1 bg-black">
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
                <BackButton onPress={() => setExitModalVisible(true)} />
            )}

            {!isPreviewMode && (
                <Pressable
                    onPress={() => {
                        setIsOnboarding(true);
                        showColorBarTip();
                    }}
                    hitSlop={8}
                    style={{
                        position: "absolute",
                        left: 40,
                        top: top + 80,
                        zIndex: 10,
                    }}
                >
                    <InfoIcon />
                </Pressable>
            )}

            {isCurrentSaved ? (
                <ConfirmationModal
                    showModal={exitModalVisible}
                    setShowModal={setExitModalVisible}
                    title="Leave this screen?"
                    cancelLabel="Keep Editing"
                    confirmLabel="Exit"
                    onConfirm={() => router.navigate("/recolouring")}
                />
            ) : color && color !== DEFAULT_COLOR ? (
                <ConfirmationModal
                    showModal={exitModalVisible}
                    setShowModal={setExitModalVisible}
                    title="Unsaved changes"
                    text="Save your recoloured image before leaving?"
                    cancelLabel="Keep Editing"
                    confirmLabel="Save and Exit"
                    onConfirm={() => router.navigate("/recolouring")}
                />
            ) : (
                <ConfirmationModal
                    showModal={exitModalVisible}
                    setShowModal={setExitModalVisible}
                    title="Reselect your image?"
                    cancelLabel="Cancel"
                    confirmLabel="Confirm"
                    onConfirm={() => router.navigate("/recolouring")}
                />
            )}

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
                saveActive={isCurrentSaved}
                polishDone={!!enhancedEntry}
                onPolish={
                    color ? () => setPolishSaveModalVisible(true) : undefined
                }
                onSave={color ? () => setSaveModalVisible(true) : undefined}
                showLabels={isOnboarding}
                dimButtons={isOnboarding}
                polishActive={isPolishStep}
                polishButtonRef={polishButtonRef}
                polishLabelRef={polishLabelRef}
            />

            {!isPreviewMode && (
                <>
                    {/*
                     * ColorPickerModal renders before ColorBar in JSX so that ColorBar
                     * (rendered after) appears on top of the picker's backdrop.
                     */}
                    <ColorPickerModal
                        ref={pickerSheetRef}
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
                        ref={colorBarRef}
                        addButtonRef={addButtonRef}
                        paletteButtonRef={paletteButtonRef}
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
            <ConfirmationModal
                showModal={saveModalVisible}
                setShowModal={setSaveModalVisible}
                title="Save Your Image?"
                text="You'll be able to view this image from your gallery."
                confirmLabel="Confirm"
                onConfirm={() => {
                    if (!color || !imageUri || !selectedSurface) return;
                    saveRecolouredImage(
                        {
                            enhancedTempPath,
                            imageUri,
                            maskBase64: activeMask,
                            colorHex: color,
                            area: selectedSurface,
                            maskOpacity: 0.85,
                        },
                        {
                            onSuccess: () => {
                                setSavedKeys((prev) =>
                                    new Set(prev).add(
                                        `${color}_${selectedSurface}`,
                                    ),
                                );
                                showToast("Preview Image Saved");
                            },
                        },
                    );
                }}
            />

            <ConfirmationModal
                showModal={polishSaveModalVisible}
                setShowModal={setPolishSaveModalVisible}
                title="Polish and Save?"
                text="Polishing enhances image quality and refines color details."
                confirmLabel="Confirm"
                onConfirm={() => {
                    if (
                        !color ||
                        !imageUri ||
                        !imageMimeType ||
                        !selectedSurface
                    )
                        return;
                    enhanceImage(
                        {
                            uri: imageUri,
                            mimeType: imageMimeType,
                            colorHex: color,
                            area: selectedSurface,
                        },
                        {
                            onSuccess: (data) => {
                                saveRecolouredImage(
                                    {
                                        enhancedTempPath: data.tempPath,
                                        imageUri,
                                        maskBase64: activeMask,
                                        colorHex: color,
                                        area: selectedSurface,
                                        maskOpacity: 0.85,
                                    },
                                    {
                                        onSuccess: () => {
                                            setSavedKeys((prev) =>
                                                new Set(prev).add(
                                                    `${color}_${selectedSurface}`,
                                                ),
                                            );
                                            showToast("Polished image saved");
                                        },
                                    },
                                );
                            },
                        },
                    );
                }}
            />

            <SkiaProgressOverlay
                visible={isEnhancePending}
                label="Enhancing your room..."
                fillDuration={40000}
            />
            <SkiaProgressOverlay
                visible={isSavePending}
                label="Saving your image..."
            />
        </View>
    );
}
