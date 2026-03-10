import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";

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
            className={`rounded-xl flex-row items-center justify-center px-6 py-3.5 ${className ?? ""}`}
        >
            {({ pressed }) => {
                const state = disabled
                    ? "disabled"
                    : pressed
                      ? "pressed"
                      : "default";

                const bgColor = {
                    default: reanoColors.neutral[100],
                    pressed: reanoColors.neutral[20],
                    disabled: reanoColors.neutral[30],
                }[state];

                const textColor = {
                    default: reanoColors.neutral[0],
                    pressed: reanoColors.neutral[100],
                    disabled: reanoColors.neutral[50],
                }[state];

                const hasShadow = state === "pressed";

                return (
                    <>
                        <View
                            style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: bgColor,
                                borderRadius: 12,
                                ...(hasShadow && reanoShadows.default),
                            }}
                        />
                        <Text
                            style={{
                                color: textColor,
                                fontFamily: "RethinkSans_600SemiBold",
                            }}
                            className="text-reano-button leading-5"
                        >
                            {children}
                        </Text>
                    </>
                );
            }}
        </Pressable>
    );
}
