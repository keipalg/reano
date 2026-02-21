import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";

export default function AccordionRow({
    label,
    open,
    onToggle,
    children,
    isLast = false,
    count,
}: {
    label: string;
    open: boolean;
    onToggle: () => void;
    children?: React.ReactNode;
    isLast?: boolean;
    count?: number;
}) {
    return (
        <View
            className={`border-t border-gray-100 pt-4 mt-4 ${isLast ? "pb-8" : ""}`}
        >
            <Pressable
                onPress={onToggle}
                className="flex-row items-center justify-between"
            >
                <View className="flex-row items-center gap-2">
                    <Text bold>{label}</Text>
                    {count !== undefined && count > 0 && (
                        <View className="bg-gray-900 rounded-full px-1.5 py-0.5 items-center justify-center">
                            <Text className="text-white text-xs leading-none">
                                {count}
                            </Text>
                        </View>
                    )}
                </View>
                <Ionicons
                    name={open ? "remove-outline" : "add-outline"}
                    size={20}
                    color="#000"
                />
            </Pressable>
            {open ? children : null}
        </View>
    );
}
