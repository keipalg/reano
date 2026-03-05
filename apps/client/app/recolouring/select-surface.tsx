import BackButton from "@/components/common/button/BackButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import SecondaryButton from "@/components/common/button/SecondaryButton";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import RecolouringCanvas from "@/components/recolouring/RecolouringCanvas";
import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { Surface, useRecolouringStore } from "@/store/recolouringStore";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

const SURFACES: Surface[] = ["wall", "floor"];

export default function SelectSurfaceScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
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
    const [reselectModalVisible, setReselectModalVisible] = useState(false);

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
            <BackButton onPress={() => setReselectModalVisible(true)} />
            <SafeAreaView
                edges={["top", "left", "right"]}
                className="flex-1 px-4"
            >
                <VStack className="flex-1 gap-4 pt-20 pb-4">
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

                    {bothMasksNull ? (
                        <Text className="text-red-500 text-center text-sm">
                            Unable to detect wall or floor. Please select
                            another photo.
                        </Text>
                    ) : (
                        <VStack space="sm" className="pt-4">
                            <Text className="text-center text-reano-h2">
                                Select the surface to recolor
                            </Text>
                            <View className="flex-row gap-2 pt-4">
                                {SURFACES.map((surface) => (
                                    <SecondaryButton
                                        key={surface}
                                        className="flex-1 h-14"
                                        selected={selectedSurface === surface}
                                        disabled={
                                            isMaskPending ||
                                            masks?.[surface] === null
                                        }
                                        onPress={() =>
                                            setSelectedSurface(surface)
                                        }
                                    >
                                        {surface.charAt(0).toUpperCase() +
                                            surface.slice(1)}
                                    </SecondaryButton>
                                ))}
                            </View>
                        </VStack>
                    )}
                </VStack>
            </SafeAreaView>

            <View
                className="px-4 pt-2"
                style={{ paddingBottom: insets.bottom + 16 }}
            >
                <PrimaryButton
                    onPress={() => {
                        if (isMaskPending || !selectedSurface) return;
                        storeSetSelectedSurface(selectedSurface);
                        setSelectedColor(null);
                        router.push("/recolouring/apply-color");
                    }}
                    className={`h-14 ${isMaskPending || !selectedSurface ? "opacity-40" : ""}`}
                >
                    Continue
                </PrimaryButton>
            </View>
            <ConfirmationModal
                showModal={reselectModalVisible}
                setShowModal={setReselectModalVisible}
                title="Reselect your image?"
                cancelLabel="No"
                confirmLabel="Yes"
                onConfirm={() => router.navigate("/recolouring")}
            />
        </View>
    );
}
