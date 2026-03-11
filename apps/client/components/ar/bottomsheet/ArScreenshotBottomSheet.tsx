import IconButtonWithText from "@/components/common/button/IconButtonWithText";
import { Box } from "@/components/ui/box";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from "@gorhom/bottom-sheet";
import { RefObject } from "react";
import { Text } from "react-native";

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
            enableDynamicSizing
            enablePanDownToClose={true}
            enableContentPanningGesture={false}
            backdropComponent={(props) => (
                <BottomSheetBackdrop
                    {...props}
                    disappearsOnIndex={-1}
                    appearsOnIndex={0}
                    opacity={0.5}
                />
            )}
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
