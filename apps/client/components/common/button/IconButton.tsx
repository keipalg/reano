import { forwardRef } from "react";
import { View, Pressable, Text } from "react-native";
import { ReanoIcon } from "../icons/ReanoIcon";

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
    activeClassName
}, ref?) => {
    const iconName = active ? nameActive || name : name;

    return (
        <Pressable
            disabled={disable}
            ref={ref}
            onPress={onPress}
            hitSlop={hitSlop}
            className={`flex-col items-center gap-1 ${disable ? "opacity-50" : ""} ${className}`}
        >
            <View className={`border-2 rounded-full p-2 ${active ? `border-reano-main-100 ${activeClassName}` : ""}`}>
                <ReanoIcon name={iconName} size={size} />
            </View>
            <Text className={`text-sm font-heading ${active ? "text-reano-main-100" : ""}`}>{text}</Text>
        </Pressable>
    );
});

export default IconButton;