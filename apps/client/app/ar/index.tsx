import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Device from "expo-device";

import FurnitureListBottomSheet from "@/components/furnitureList/furnitureListBottomSheet";
import { Text } from "@/components/ui/text";
import { Box } from "@/components/ui/box";
import { useRef } from "react";
import ARView from "@/components/ar/arView";

// TODO: Replace placeholder with real AR view
export default function ARScreen() {
    const router = useRouter();
    const navigatorRef = useRef<any>(null);
    const arEnabled = process.env.EXPO_PUBLIC_ENABLE_AR === "true";

    const handleTakeScreenshot = async () => {
        if (!navigatorRef.current) return;

        try {
            const time = new Date().getTime();
            const result = await navigatorRef.current._takeScreenshot(
                `ar_screenshot_${time}`,
                true,
            );
            console.log("Screenshot result:", result);
        } catch (error) {
            console.error("Error taking screenshot:", error);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-gray-100">
            {/* Back button */}
            <Pressable
                onPress={() => router.back()}
                className="px-4 pt-2 pb-1"
                hitSlop={12}
            >
                <Ionicons name="arrow-back-outline" size={24} color="#000" />
            </Pressable>

            {/* AR placeholder */}
            <Box className="flex-1 bg-black relative">
                {arEnabled && Device.isDevice ? (
                    <ARView />
                ) : (
                    <Text className="text-white text-center mt-4">
                        AR View is only available on physical devices.
                    </Text>
                )}
                <Pressable
                    className="absolute bottom-24 self-center justify-center items-center 
                    w-16 h-16 border-2 border-white rounded-full"
                    onPress={handleTakeScreenshot}
                >
                    <Ionicons name="camera" size={32} color="white" />
                </Pressable>
            </Box>

            {/* Furniture list bottom sheet */}
            <FurnitureListBottomSheet />
        </SafeAreaView>
    );
}
