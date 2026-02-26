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
import createClient from "@/utils/honoClient";
import { useAuthStore } from "@/store/authStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import { fetchVisionBoardDetail } from "@/utils/furnitureApi";

// TODO: Replace placeholder with real AR view
export default function ARScreen() {
    const router = useRouter();
    const navigatorRef = useRef<any>(null);
    const arEnabled = process.env.EXPO_PUBLIC_ENABLE_AR === "true";
    const token = useAuthStore((state) => state.token);
    const userId = useAuthStore((state) => state.user?.id);
    const selectedVisionBoardId = useVisionBoardStore(
        (state) => state.selectedVisionBoardId,
    );

    const handleTakeScreenshot = async () => {
        console.log(navigatorRef.current);
        if (!navigatorRef.current) return;

        try {
            const timestamp = new Date().getTime();
            const filename = `screenshot_${timestamp}`;
            const result = await navigatorRef.current._takeScreenshot(
                filename,
                true,
            );

            if (!result?.success || !result?.url) {
                return;
            }

            const sourceUri = result.url;
            const client = createClient(token ?? "");

            let sceneTitle = "Untitled Scene";
            let roomTypeId: string | undefined;
            if (selectedVisionBoardId && token) {
                try {
                    const vbDetail = await fetchVisionBoardDetail(
                        token,
                        selectedVisionBoardId,
                    );
                    const roomTypeName = vbDetail.roomTypes[0]?.name;
                    sceneTitle = roomTypeName
                        ? `${vbDetail.title} - ${roomTypeName}`
                        : vbDetail.title;
                    roomTypeId = vbDetail.roomTypes[0]?.id;
                } catch (e) {
                    console.error("Failed to fetch VB details:", e);
                }
            }

            const thumbnailPath = `screenshots/${userId}/${timestamp}.png`;

            const sceneRes = await client.api.ar.scene.$post({
                json: {
                    title: sceneTitle,
                    roomType: roomTypeId,
                    thumbnailPath,
                },
            });

            if (!sceneRes.ok) {
                console.error("Failed to create scene");
                console.error(await sceneRes.text());
                return;
            }

            const { id: sceneId } = await sceneRes.json();

            const uploadRes = await client.api.ar.screenshot.$post({
                form: {
                    sceneId,
                    thumbnailPath,
                    file: {
                        uri: sourceUri,
                        type: "image/png",
                        name: `${filename}.png`,
                    } as unknown as File,
                },
            });

            if (!uploadRes.ok) {
                console.error("Failed to upload screenshot");
                return;
            }

            console.log("Screenshot saved and uploaded successfully");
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
                    <ARView ref={navigatorRef} />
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
