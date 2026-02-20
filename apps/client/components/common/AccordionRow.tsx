import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";

export default function AccordionRow({
    label,
    open,
    onToggle,
    children,
    isLast = false,
}: {
    label: string;
    open: boolean;
    onToggle: () => void;
    children?: React.ReactNode;
    isLast?: boolean;
}) {
    return (
        <View
            className={`border-t border-gray-100 pt-4 mt-4 ${isLast ? "pb-8" : ""}`}
        >
            <Pressable
                onPress={onToggle}
                className="flex-row items-center justify-between"
            >
                <Text bold>{label}</Text>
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
