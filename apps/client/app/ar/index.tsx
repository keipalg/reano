import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import FurnitureListBottomSheet from "@/components/furnitureList/furnitureListBottomSheet";
import { Text } from "@/components/ui/text";

// TODO: Replace placeholder with real AR view
export default function ARScreen() {
    const router = useRouter();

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
            <View className="flex-1 items-center justify-center gap-3">
                <Ionicons name="cube-outline" size={64} color="#ccc" />
                <Text className="text-gray-400">AR view coming soon</Text>
            </View>

            {/* Furniture list bottom sheet */}
            <FurnitureListBottomSheet />
        </SafeAreaView>
    );
}
