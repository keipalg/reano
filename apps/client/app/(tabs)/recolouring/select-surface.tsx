import BackButton from "@/components/common/button/BackButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import RecolouringCanvas from "@/components/recolouring/RecolouringCanvas";
import { Box } from "@/components/ui/box";
import { Button, ButtonGroup, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { Surface, useRecolouringStore } from "@/store/recolouringStore";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SURFACES: Surface[] = ["wall", "floor"];

export default function SelectSurfaceScreen() {
    const router = useRouter();
    const imageUri = useRecolouringStore((state) => state.imageUri);
    const masks = useRecolouringStore((state) => state.masks);
    const isMaskPending = useRecolouringStore((state) => state.isMaskPending);
    const storeSetSelectedSurface = useRecolouringStore(
        (state) => state.setSelectedSurface,
    );
    const setSelectedColor = useRecolouringStore(
        (state) => state.setSelectedColor,
    );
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
        <View className="flex-1 bg-white">
            <BackButton />
            <SafeAreaView edges={["top", "left", "right"]} className="flex-1 px-4">
                <VStack className="flex-1 gap-4 pt-20">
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
                                color={null}
                                width={canvasSize.width}
                                height={canvasSize.height}
                                initialFit="contain"
                                enableGestures={false}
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
                    <VStack space="md" className="pb-4">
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
                                                {surface
                                                    .charAt(0)
                                                    .toUpperCase() +
                                                    surface.slice(1)}
                                            </ButtonText>
                                        </Button>
                                    ))}
                                </ButtonGroup>
                            </>
                        )}
                        <PrimaryButton
                            onPress={() => {
                                if (isMaskPending || !selectedSurface) return;
                                storeSetSelectedSurface(selectedSurface);
                                setSelectedColor(null);
                                router.push("/recolouring/apply-color");
                            }}
                            className={
                                isMaskPending || !selectedSurface
                                    ? "opacity-40"
                                    : ""
                            }
                        >
                            Continue
                        </PrimaryButton>
                    </VStack>
                </VStack>
            </SafeAreaView>
        </View>
    );
}
