import { Pressable } from "react-native";

import { Text } from "@/components/ui/text";

export default function PrimaryButton({
    onPress,
    children,
    className,
    disabled = false,
}: {
    onPress?: () => void;
    children: string;
    className?: string;
    disabled?: boolean;
}) {
    return (
        <Pressable
            disabled={disabled}
            onPress={onPress}
            className={`bg-black rounded-xl px-6 py-3.5 flex-row items-center justify-center ${className ?? ""}`}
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
