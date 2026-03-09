import { Pressable, View } from "react-native";

import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { Text } from "@/components/ui/text";

export default function AccordionRow({
    label,
    open,
    onToggle,
    children,
    isFirst = false,
    isLast = false,
    count,
}: {
    label: string;
    open: boolean;
    onToggle: () => void;
    children?: React.ReactNode;
    isFirst?: boolean;
    isLast?: boolean;
    count?: number;
}) {
    return (
        <View
            className={`${isFirst ? "" : "border-t border-black"} pt-4 mt-4 ${isLast ? "border-b border-black pb-4 mb-8" : ""}`}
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
                <ReanoIcon
                    name={open ? "minus" : "plus"}
                    size={20}
                />
            </Pressable>
            {open ? children : null}
        </View>
    );
}
