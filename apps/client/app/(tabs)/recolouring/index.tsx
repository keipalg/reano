import BackButton from "@/components/common/button/BackButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useGenerateMasks } from "@/hooks/recolouring/useGenerateMasks";
import { useSuggestColors } from "@/hooks/recolouring/useSuggestColors";
import { useRecolouringStore } from "@/store/recolouringStore";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RecolouringScreen() {
    const router = useRouter();
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setImageMimeType = useRecolouringStore(
        (state) => state.setImageMimeType,
    );
    const { generateMasks } = useGenerateMasks();
    const { suggestColors } = useSuggestColors();

    async function handlePickFromGallery() {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
            allowsEditing: false,
        });

        if (result.canceled) return;

        const asset = result.assets[0];
        const mimeType = asset.mimeType ?? "image/jpeg";

        setImageUri(asset.uri);
        setImageMimeType(mimeType);
        generateMasks({ uri: asset.uri, mimeType });
        suggestColors({ uri: asset.uri, mimeType });
        router.push("/recolouring/select-surface");
    }

    return (
        <View className="flex-1 bg-white">
            <BackButton onPress={() => router.navigate("/")} />
            <SafeAreaView edges={["top", "left", "right"]} className="flex-1 px-4">
                <VStack className="flex-1 pt-20 gap-4">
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
                    <VStack space="md" className="pb-4">
                        <PrimaryButton onPress={handlePickFromGallery}>
                            Take or Choose a Photo
                        </PrimaryButton>
                        <PrimaryButton>Choose from Image Gallery</PrimaryButton>
                    </VStack>
                </VStack>
            </SafeAreaView>
        </View>
    );
}
