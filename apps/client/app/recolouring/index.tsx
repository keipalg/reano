import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { VStack } from "@/components/ui/vstack";
import { useRouter } from "expo-router";
import { useRecolouringStore } from "@/store/recolouringStore";
import * as ImagePicker from "expo-image-picker";

export default function RecolouringScreen() {
    const router = useRouter();
    const setImageUri = useRecolouringStore((state) => state.setImageUri);

    async function handlePickFromGallery() {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
            allowsEditing: false,
        });

        if (result.canceled) return;

        setImageUri(result.assets[0].uri);
        router.push("/recolouring/select-surface");
    }

    return (
        <SafeAreaView className="flex-1 bg-white px-4">
            <VStack className="flex-1 pt-6 gap-4">
                <Heading size="2xl">Image Recolouring</Heading>
                <Text className="text-gray-500">
                    Choose a photo to recolour your wall or floor instantly
                </Text>

                {/* Portrait image placeholder */}
                <Box className="flex-1 bg-gray-100 rounded-2xl items-center justify-center">
                    <Text className="text-gray-400 text-sm">
                        No photo selected
                    </Text>
                </Box>

                {/* Action buttons */}
                <VStack space="md" className="pb-6">
                    <Button size="lg" onPress={handlePickFromGallery}>
                        <ButtonText>Take or Choose a Photo</ButtonText>
                    </Button>
                    <Button size="lg">
                        <ButtonText>Choose from Image Gallery</ButtonText>
                    </Button>
                </VStack>
            </VStack>
        </SafeAreaView>
    );
}
