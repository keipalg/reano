import { Pressable, View } from "react-native";

import {
    ReanoIcon,
    type ReanoIconName,
} from "@/components/common/icons/ReanoIcon";
import { Text } from "@/components/ui/text";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";

type OutlinedIconButtonProps = {
    icon: ReanoIconName;
    label: string;
    onPress: () => void;
    active?: boolean;
    variant?: "primary" | "secondary" | "outlined";
    className?: string;
};

export function OutlinedIconButton({
    icon,
    label,
    onPress,
    active = false,
    variant = "outlined",
    className = "",
}: OutlinedIconButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center justify-center gap-2 rounded-xl px-4 ${className}`}
            style={{ height: 48 }}
        >
            {({ pressed }) => {
                let bgColor: string;
                let iconColor: string;
                let textColor: string;
                let borderWidth = 0;
                let borderColor = "transparent";
                const hasShadow = pressed;

                if (variant === "primary") {
                    bgColor = pressed
                        ? reanoColors.neutral[20]
                        : reanoColors.neutral[100];
                    iconColor = pressed
                        ? reanoColors.neutral[100]
                        : reanoColors.neutral[0];
                    textColor = pressed
                        ? reanoColors.neutral[100]
                        : reanoColors.neutral[0];
                } else if (variant === "secondary") {
                    bgColor = pressed
                        ? reanoColors.main[0]
                        : reanoColors.neutral[0];
                    iconColor = reanoColors.neutral[100];
                    textColor = reanoColors.neutral[100];
                    borderWidth = pressed ? 0 : 2;
                    borderColor = pressed
                        ? "transparent"
                        : reanoColors.neutral[100];
                } else {
                    bgColor = active
                        ? reanoColors.neutral[20]
                        : reanoColors.neutral[0];
                    iconColor = reanoColors.neutral[100];
                    textColor = reanoColors.neutral[100];
                    borderWidth = 2;
                    borderColor = reanoColors.neutral[50];
                }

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
                        <ReanoIcon name={icon} size={24} color={iconColor} />
                        <Text
                            style={{
                                color: textColor,
                                fontFamily: "RethinkSans_600SemiBold",
                            }}
                            className="text-reano-button leading-5"
                        >
                            {label}
                        </Text>
                    </>
                );
            }}
        </Pressable>
    );
}
