import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { Pressable } from "react-native";

type IconButtonProps = {
    name: ComponentProps<typeof Ionicons>["name"];
    onPress?: () => void;
    size?: number;
    color?: string;
    className?: string;
    hitSlop?: number;
};

export default function IconButton({
    name,
    onPress,
    size = 24,
    color = "#000",
    className,
    hitSlop = 8,
}: IconButtonProps) {
    return (
        <Pressable onPress={onPress} hitSlop={hitSlop} className={className}>
            <Ionicons name={name} size={size} color={color} />
        </Pressable>
    );
}
