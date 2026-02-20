import { Pressable } from "react-native";

import { Text } from "@/components/ui/text";

export default function PrimaryButton({
    onPress,
    children,
    className,
}: {
    onPress?: () => void;
    children: string;
    className?: string;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`bg-black rounded-xl items-center justify-center h-11 ${className ?? ""}`}
        >
            <Text
                className="text-white text-sm font-semibold leading-5 tracking-[0.1px]"
                style={{ fontFamily: "RethinkSans_600SemiBold" }}
            >
                {children}
            </Text>
        </Pressable>
    );
}
