import { useState } from "react";
import { View, Pressable, Text } from "react-native";
import { ReanoIcon } from "../icons/ReanoIcon";

type IconButtonProps = {
    name: React.ComponentProps<typeof ReanoIcon>["name"];
    nameActive?: React.ComponentProps<typeof ReanoIcon>["name"];
    active?: boolean;
    size?: number;
    onPress?: () => void;
    className?: string;
    hitSlop?: number;
};

export default function IconButton({
    name,
    nameActive,
    active = false,
    size = 44,
    onPress,
    className,
    hitSlop = 8,
}: IconButtonProps) {

    const iconName = active && nameActive ? nameActive : name;


    return (
        <Pressable
            onPress={onPress}
            hitSlop={hitSlop}
            className={`flex-col items-center gap-1 ${className}`}
        >
            <ReanoIcon name={iconName} size={size} />
        </Pressable>
    );
}