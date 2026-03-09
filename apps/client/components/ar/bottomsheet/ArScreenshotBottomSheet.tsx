import IconButtonWithText from "@/components/common/button/IconButtonWithText";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import { RefObject } from "react";

type ArScreenshotBottomSheetProps = {
    previewSheetRef: RefObject<BottomSheet | null>;
    isUploading: boolean;
    handleRecolourRoom: () => void;
    handleRetakePhoto: () => void;
    handleSaveToGallery: () => void;
    handleClosePreview: () => void;
    setHeight: (height: number) => void;
    isVideoPreview?: boolean;
};

export const ArScreenshotBottomSheet = ({
    previewSheetRef,
    isUploading,
    handleRecolourRoom,
    handleRetakePhoto,
    handleSaveToGallery,
    handleClosePreview,
    setHeight,
    isVideoPreview = false,
}: ArScreenshotBottomSheetProps) => {
    const handleOnLayoutChange = (event: any) => {
        const { height } = event.nativeEvent.layout;
        setHeight(height);
    };
    return (
        <BottomSheet
            ref={previewSheetRef}
            index={-1}
            onClose={handleClosePreview}
            enablePanDownToClose={true}
            enableContentPanningGesture={false}
            backgroundStyle={{ backgroundColor: "white" }}
        >
            <BottomSheetView
                onLayout={(event) => handleOnLayoutChange(event)}
                className="flex-1 px-6 pt-2"
            >
                <Heading className="text-center text-lg font-semibold mb-6">
                    Choose Your Next Step
                </Heading>

                <Box className="gap-3 mb-6">
                    {/* Recolour Button - hidden for video previews */}
                    {!isVideoPreview && (
                        <IconButtonWithText
                            text="Recolour Your Room"
                            icon={
                                <Ionicons
                                    name="color-palette-outline"
                                    size={24}
                                    color="#374151"
                                />
                            }
                            onPress={handleRecolourRoom}
                            disabled={isUploading}
                            isArrow={false}
                        />
                    )}

                    {/* Retake Button */}
                    <IconButtonWithText
                        text={isVideoPreview ? "Retake Video" : "Retake Photo"}
                        icon={
                            <Ionicons
                                name="camera-outline"
                                size={24}
                                color="#374151"
                            />
                        }
                        onPress={handleRetakePhoto}
                        disabled={isUploading}
                        isArrow={false}
                    />

                    {/* Save Button */}
                    <IconButtonWithText
                        text={
                            isUploading
                                ? "Saving..."
                                : "Save to your App Gallery"
                        }
                        icon={
                            <Ionicons
                                name="images-outline"
                                size={24}
                                color="#374151"
                            />
                        }
                        onPress={handleSaveToGallery}
                        disabled={isUploading}
                        isArrow={false}
                    />
                </Box>
            </BottomSheetView>
        </BottomSheet>
    );
};
