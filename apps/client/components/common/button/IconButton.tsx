import { forwardRef } from "react";
import { View, Pressable, Text } from "react-native";
import { ReanoIcon } from "../icons/ReanoIcon";
import { reanoShadows } from "@/constants/borders";
import { reanoColors } from "@/constants/colors";

type IconButtonProps = {
    name: React.ComponentProps<typeof ReanoIcon>["name"];
    nameActive?: React.ComponentProps<typeof ReanoIcon>["name"];
    active?: boolean;
    disable?: boolean;
    size?: number;
    onPress?: () => void;
    className?: string;
    hitSlop?: number;
    text: string;
    activeClassName?: string;
    iconPadding?: number;
    labelGap?: number;
};

const IconButton = forwardRef<View, IconButtonProps>(({
    name,
    nameActive,
    active = false,
    disable = false,
    size = 24,
    onPress,
    className,
    hitSlop = 8,
    text,
    activeClassName,
    iconPadding = 8,
    labelGap = 4,
}, ref?) => {
    return (
        <Pressable
            disabled={disable}
            ref={ref}
            onPress={onPress}
            hitSlop={hitSlop}
            className={`flex-col items-center ${disable ? "opacity-50" : ""} ${className}`}
            style={{ gap: labelGap }}
        >
            {({ pressed }) => (
                <>
                    <View
                        style={{
                            borderWidth: active ? 0 : 2,
                            borderRadius: 1000,
                            padding: active ? iconPadding + 2 : iconPadding,
                            borderColor: pressed ? reanoColors.main[100] : reanoColors.neutral[100],
                            backgroundColor: active ? reanoColors.main[100] : pressed ? reanoColors.main[0] : "transparent",
                            ...((pressed || active) && reanoShadows.default),
                        }}
                    >
                        <ReanoIcon
                            name={(active || pressed) ? nameActive || name : name}
                            size={size}
                            color={active ? "#ffffff" : pressed ? reanoColors.main[100] : reanoColors.neutral[100]}
                        />
                    </View>
                    <Text
                        style={{
                            color: pressed || active ? reanoColors.main[100] : undefined,
                            fontSize: 11,
                            fontFamily: "RethinkSans_600SemiBold",
                        }}
                    >{text}</Text>
                </>
            )}
        </Pressable>
    );
});

export default IconButton;