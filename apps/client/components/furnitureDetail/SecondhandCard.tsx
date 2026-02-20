import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

export default function SecondhandCard() {
    return (
        <View className="bg-gray-50 border border-gray-200 rounded-xl p-3 mr-3 w-[140px]">
            <View className="flex-row items-center justify-between">
                <Text size="xs" bold className="text-blue-600">
                    ebay
                </Text>
                <Ionicons name="chevron-forward" size={14} color="#9ca3af" />
            </View>
            <Text bold className="mt-2">
                C$0.00
            </Text>
            <Text size="xs" className="text-gray-400">
                Per resell
            </Text>
        </View>
    );
}
