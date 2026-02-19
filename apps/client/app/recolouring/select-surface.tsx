import RecolouringCanvas from "@/components/recolouring/RecolouringCanvas";
import { Box } from "@/components/ui/box";
import { Button, ButtonGroup, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useRecolouringStore } from "@/store/recolouringStore";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Surface = "wall" | "floor";

const SURFACES: Surface[] = ["wall", "floor"];

export default function SelectSurfaceScreen() {
    const imageUri = useRecolouringStore((state) => state.imageUri);
    const masks = useRecolouringStore((state) => state.masks);
    const isMaskPending = useRecolouringStore((state) => state.isMaskPending);
    const [selectedSurface, setSelectedSurface] = useState<Surface | null>(
        null,
    );
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        if (isMaskPending || !masks) return;

        if (masks.wall) {
            setSelectedSurface("wall");
        } else if (masks.floor) {
            setSelectedSurface("floor");
        } else {
            setSelectedSurface(null);
        }
    }, [masks, isMaskPending]);

    const bothMasksNull =
        !isMaskPending && masks !== null && !masks.wall && !masks.floor;

    const activeMask = selectedSurface
        ? (masks?.[selectedSurface] ?? null)
        : null;

    return (
        <SafeAreaView className="flex-1 bg-white px-4">
            <VStack className="flex-1 gap-4 pt-4">
                {/* Image with loading overlay */}
                <Box
                    className="flex-1 rounded-2xl overflow-hidden bg-gray-100"
                    onLayout={(e) => {
                        const { width, height } = e.nativeEvent.layout;
                        setCanvasSize({ width, height });
                    }}
                >
                    {imageUri && canvasSize.width > 0 && (
                        <RecolouringCanvas
                            imageUri={imageUri}
                            maskBase64={activeMask}
                            width={canvasSize.width}
                            height={canvasSize.height}
                        />
                    )}
                    {isMaskPending && (
                        <View className="absolute inset-0 bg-black/50 items-center justify-center">
                            <ActivityIndicator size="large" color="#fff" />
                            <Text className="text-white text-sm mt-3">
                                Analysing surfaces...
                            </Text>
                        </View>
                    )}
                </Box>

                {/* Controls */}
                <VStack space="md" className="pb-6">
                    {bothMasksNull ? (
                        <Text className="text-red-500 text-center text-sm">
                            Unable to detect wall or floor. Please select
                            another photo.
                        </Text>
                    ) : (
                        <>
                            <Text className="text-gray-500">
                                Select the surface to recolor
                            </Text>
                            <ButtonGroup flexDirection="row" space="sm">
                                {SURFACES.map((surface) => (
                                    <Button
                                        key={surface}
                                        className="flex-1"
                                        variant={
                                            selectedSurface === surface
                                                ? "solid"
                                                : "outline"
                                        }
                                        isDisabled={
                                            isMaskPending ||
                                            masks?.[surface] === null
                                        }
                                        onPress={() =>
                                            setSelectedSurface(surface)
                                        }
                                    >
                                        <ButtonText>
                                            {surface.charAt(0).toUpperCase() +
                                                surface.slice(1)}
                                        </ButtonText>
                                    </Button>
                                ))}
                            </ButtonGroup>
                        </>
                    )}
                    <Button
                        size="lg"
                        isDisabled={isMaskPending || !selectedSurface}
                    >
                        <ButtonText>Continue</ButtonText>
                    </Button>
                </VStack>
            </VStack>
        </SafeAreaView>
    );
}
