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
                    <Text size="md" className="font-reano-medium">
                        {label}
                    </Text>
                    {count !== undefined && count > 0 && (
                        <View
                            className="bg-reano-main-100 rounded-full items-center justify-center"
                            style={{ width: 16, height: 16 }}
                        >
                            <Text
                                className="text-white font-bold"
                                style={{
                                    fontSize: 9,
                                    lineHeight: 16,
                                    textAlign: "center",
                                }}
                            >
                                {count}
                            </Text>
                        </View>
                    )}
                </View>
                <ReanoIcon name={open ? "minus" : "plus"} size={20} />
            </Pressable>
            {open ? children : null}
        </View>
    );
}
