import IconButtonWithText from "@/components/common/button/IconButtonWithText";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { Box } from "@/components/ui/box";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useSpotlightStore } from "@/store/spotlightStore";
import { useSpotlightTarget } from "@/hooks/useSpotlightTarget";
import { useEffect, useState, useRef, RefObject } from "react";
import { View, Text } from "react-native";

type ArScreenshotBottomSheetProps = {
    previewSheetRef: RefObject<BottomSheet | null>;
    isUploading: boolean;
    isSaved?: boolean;
    justCaptured?: boolean;
    handleRecolourRoom: () => void;
    handleRetakePhoto: () => void;
    handleSaveToGallery: () => void;
    handleClosePreview: () => void;
    setHeight: (height: number) => void;
    isVideoPreview?: boolean;
};

type TooltipStep = "recolour" | "retake" | "save" | "done" | null;

export const ArScreenshotBottomSheet = ({
    previewSheetRef,
    isUploading,
    isSaved = false,
    justCaptured = false,
    handleRecolourRoom,
    handleRetakePhoto,
    handleSaveToGallery,
    handleClosePreview,
    setHeight,
    isVideoPreview = false,
}: ArScreenshotBottomSheetProps) => {
    const hasSeenScreenshotTip = useOnboardingStore(
        (state) => state.hasSeenScreenshotTip,
    );
    const markScreenshotTipSeen = useOnboardingStore(
        (state) => state.markScreenshotTipSeen,
    );

    const [tooltipStep, setTooltipStep] = useState<TooltipStep>(null);
    const hasStartedTooltips = useRef(false);

    const handleOnLayoutChange = (event: any) => {
        const { height } = event.nativeEvent.layout;
        setHeight(height);
    };

    const { ref: recolourRef, trigger: triggerRecolour } = useSpotlightTarget(
        {
            text: "Change the colour of walls or floors in your photo",
        },
        {
            tooltipPosition: "above",
            tooltipWidth: 256,
        },
    );

    const { ref: retakeRef, trigger: triggerRetake } = useSpotlightTarget(
        {
            text: "Take a new photo if you're not satisfied",
        },
        {
            tooltipPosition: "above",
            tooltipWidth: 256,
        },
    );

    const { ref: saveRef, trigger: triggerSave } = useSpotlightTarget(
        {
            text: "Save your photo to the app gallery",
        },
        {
            tooltipPosition: "above",
            tooltipWidth: 256,
        },
    );

    // Start tooltips when screenshot is just captured (photo only, first time)
    useEffect(() => {
        if (
            justCaptured &&
            !isVideoPreview &&
            !hasSeenScreenshotTip &&
            !hasStartedTooltips.current
        ) {
            hasStartedTooltips.current = true;
            const timer = setTimeout(() => {
                setTooltipStep("recolour");
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [justCaptured, isVideoPreview, hasSeenScreenshotTip]);

    // Mark as seen when component unmounts (user closed bottom sheet)
    useEffect(() => {
        return () => {
            if (hasStartedTooltips.current && !hasSeenScreenshotTip) {
                markScreenshotTipSeen();
            }
        };
    }, []);

    // Handle triggering each tooltip step
    useEffect(() => {
        if (tooltipStep === "recolour") {
            triggerRecolour();
        } else if (tooltipStep === "retake") {
            triggerRetake();
        } else if (tooltipStep === "save") {
            triggerSave();
        } else if (tooltipStep === "done") {
            markScreenshotTipSeen();
            setTooltipStep(null);
        }
    }, [
        tooltipStep,
        triggerRecolour,
        triggerRetake,
        triggerSave,
        markScreenshotTipSeen,
    ]);

    // Listen for spotlight dismiss to advance to next step
    useEffect(() => {
        const unsubscribe = useSpotlightStore.subscribe(
            (state: any, prevState: any) => {
                if (prevState.isVisible && !state.isVisible) {
                    // Spotlight was dismissed, advance to next step
                    if (tooltipStep === "recolour") {
                        setTimeout(() => setTooltipStep("retake"), 100);
                    } else if (tooltipStep === "retake") {
                        setTimeout(() => setTooltipStep("save"), 100);
                    } else if (tooltipStep === "save") {
                        setTimeout(() => setTooltipStep("done"), 100);
                    }
                }
            },
        );
        return () => unsubscribe();
    }, [tooltipStep]);

    return (
        <BottomSheet
            ref={previewSheetRef}
            index={-1}
            onClose={handleClosePreview}
            enableDynamicSizing
            enablePanDownToClose={true}
            enableContentPanningGesture={false}
            backgroundStyle={{
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
            }}
        >
            <BottomSheetView
                onLayout={(event) => handleOnLayoutChange(event)}
                className="flex-1 px-8 pt-6"
            >
                <Text
                    style={{
                        textAlign: "center",
                        fontSize: 18,
                        fontFamily: "RethinkSans_700Bold",
                        fontWeight: "700",
                        color: "#262626",
                        marginBottom: 14,
                    }}
                >
                    Choose Your Next Step
                </Text>

                <Box className="gap-3 mb-6">
                    {/* Recolour Button - hidden for video previews */}
                    {!isVideoPreview && (
                        <View ref={recolourRef}>
                            <IconButtonWithText
                                text="Recolour Your Room"
                                icon={<ReanoIcon name="recolour" size={24} />}
                                onPress={handleRecolourRoom}
                                disabled={isUploading}
                                isArrow={false}
                            />
                        </View>
                    )}

                    {/* Retake Button */}
                    <View ref={retakeRef}>
                        <IconButtonWithText
                            text={
                                isVideoPreview ? "Retake Video" : "Retake Photo"
                            }
                            icon={<ReanoIcon name="takephoto" size={24} />}
                            onPress={handleRetakePhoto}
                            disabled={isUploading}
                            isArrow={false}
                        />
                    </View>

                    {/* Save Button */}
                    <View ref={saveRef}>
                        <IconButtonWithText
                            text={
                                isSaved
                                    ? "Saved"
                                    : isUploading
                                      ? "Saving..."
                                      : "Save to your App Gallery"
                            }
                            icon={
                                isSaved ? (
                                    <ReanoIcon name="check" size={24} />
                                ) : (
                                    <ReanoIcon name="gallery-lined" size={24} />
                                )
                            }
                            onPress={handleSaveToGallery}
                            disabled={isUploading || isSaved}
                            isArrow={false}
                        />
                    </View>
                </Box>
            </BottomSheetView>
        </BottomSheet>
    );
};
