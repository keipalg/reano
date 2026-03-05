import BackButton from "@/components/common/button/BackButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import { Box } from "@/components/ui/box";
import { VStack } from "@/components/ui/vstack";
import { useGenerateMasks } from "@/hooks/recolouring/useGenerateMasks";
import { useSuggestColors } from "@/hooks/recolouring/useSuggestColors";
import { useRecolouringStore } from "@/store/recolouringStore";
import { Image } from "expo-image";
import * as FileSystem from "expo-file-system/legacy";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

export default function PreviewScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [isLoading, setIsLoading] = useState(false);

    const imageUri = useRecolouringStore((state) => state.imageUri);
    const imageMimeType = useRecolouringStore((state) => state.imageMimeType);
    const setImageUri = useRecolouringStore((state) => state.setImageUri);

    const { generateMasks } = useGenerateMasks();
    const { suggestColors } = useSuggestColors();

    async function handleContinue() {
        if (!imageUri || !imageMimeType) return;

        setIsLoading(true);
        try {
            let localUri = imageUri;

            if (imageUri.startsWith("http")) {
                const filename = `recolour_${Date.now()}.jpg`;
                const dest = FileSystem.cacheDirectory + filename;
                await FileSystem.downloadAsync(imageUri, dest);
                localUri = dest;
                setImageUri(localUri);
            }

            generateMasks({ uri: localUri, mimeType: imageMimeType });
            suggestColors({ uri: localUri, mimeType: imageMimeType });
            router.replace("/recolouring/select-surface");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <View className="flex-1 bg-white">
            <BackButton />
            <SafeAreaView
                edges={["top", "left", "right"]}
                className="flex-1 px-4"
            >
                <VStack className="flex-1 gap-4 pt-20 pb-4">
                    <Box className="flex-1 rounded-2xl overflow-hidden bg-gray-100">
                        <Image
                            source={{ uri: imageUri ?? undefined }}
                            style={{ flex: 1 }}
                            contentFit="contain"
                        />
                        {isLoading && (
                            <View className="absolute inset-0 bg-black/50 items-center justify-center">
                                <ActivityIndicator size="large" color="#fff" />
                            </View>
                        )}
                    </Box>
                </VStack>
            </SafeAreaView>

            <View
                className="px-4"
                style={{ paddingBottom: insets.bottom + 16 }}
            >
                <PrimaryButton onPress={handleContinue} className="h-14">
                    Continue
                </PrimaryButton>
            </View>
        </View>
    );
}
