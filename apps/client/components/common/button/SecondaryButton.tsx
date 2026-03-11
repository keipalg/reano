import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";

export default function SecondaryButton({
    onPress,
    children,
    className,
    selected,
    disabled,
}: {
    onPress?: () => void;
    children: string;
    className?: string;
    selected?: boolean;
    disabled?: boolean;
}) {
    return (
        <Pressable
            disabled={disabled || selected}
            onPress={onPress}
            className={`rounded-xl flex-row items-center justify-center px-6 ${className ?? ""}`}
            style={{ height: 48 }}
        >
            {({ pressed }) => {
                const state = disabled
                    ? "disabled"
                    : pressed
                        ? "pressed"
                        : selected
                            ? "selected"
                            : "default";

                const bgColor = {
                    default: reanoColors.neutral[0],
                    pressed: reanoColors.main[0],
                    disabled: reanoColors.neutral[0],
                    selected: reanoColors.main[100],
                }[state];

                const borderWidth =
                    state === "pressed" || state === "selected" ? 0 : 2;

                const borderColor = {
                    default: reanoColors.neutral[100],
                    pressed: "transparent",
                    disabled: reanoColors.neutral[20],
                    selected: "transparent",
                }[state];

                const textColor = {
                    default: reanoColors.neutral[100],
                    pressed: reanoColors.neutral[100],
                    disabled: reanoColors.neutral[40],
                    selected: reanoColors.neutral[0],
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
                                borderWidth,
                                borderColor,
                                ...(hasShadow && reanoShadows.default),
                            }}
                        />
                        <Text
                            style={{
                                color: textColor,
                                fontFamily: "RethinkSans_600SemiBold",
                            }}
                            className="text-reano-button leading-5 tracking-[0.1px] break-words"
                        >
                            {children}
                        </Text>
                    </>
                );
            }}
        </Pressable>
    );
}
