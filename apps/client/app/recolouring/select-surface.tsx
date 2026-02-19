import { Box } from "@/components/ui/box";
import { Button, ButtonGroup, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useRecolouringStore } from "@/store/recolouringStore";
import { useState } from "react";
import { Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Surface = "wall" | "floor";

const SURFACES: Surface[] = ["wall", "floor"];

export default function SelectSurfaceScreen() {
    const imageUri = useRecolouringStore((state) => state.imageUri);
    const [selectedSurface, setSelectedSurface] = useState<Surface>("wall");

    return (
        <SafeAreaView className="flex-1 bg-white px-4">
            <VStack className="flex-1 gap-4 pt-4">
                <Box className="flex-1 rounded-2xl overflow-hidden bg-gray-100">
                    {imageUri && (
                        <Image
                            source={{ uri: imageUri }}
                            style={{ width: "100%", height: "100%" }}
                            resizeMode="cover"
                        />
                    )}
                </Box>

                <VStack space="md" className="pb-6">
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
                                onPress={() => setSelectedSurface(surface)}
                            >
                                <ButtonText>
                                    {surface.charAt(0).toUpperCase() +
                                        surface.slice(1)}
                                </ButtonText>
                            </Button>
                        ))}
                    </ButtonGroup>
                    <Button size="lg">
                        <ButtonText>Continue</ButtonText>
                    </Button>
                </VStack>
            </VStack>
        </SafeAreaView>
    );
}
