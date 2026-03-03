import { View } from "react-native";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

// TODO: Replace placeholder with actual splash asset when available
export default function SplashScreen() {
    return (
        <View className="flex-1 bg-white items-center justify-center gap-3">
            <View className="w-24 h-24 rounded-2xl bg-gray-200" />
            <Heading size="3xl" className="text-typography-900">
                reano
            </Heading>
            <Text className="text-typography-400">Your dream room starts here</Text>
        </View>
    );
}
