import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { Pressable, Text } from "react-native";
import { ReanoIcon } from "../icons/ReanoIcon";

type IconButtonWithTextProps = {
    text?: string;
    icon: React.ReactNode;
    onPress?: () => void;
    size?: number;
    textSize?: string;
    color?: string;
    className?: string;
    hitSlop?: number;
    isArrow?: boolean;
    disabled?: boolean;
};

export default function IconButtonWithText({
    text,
    icon,
    onPress,
    size = 24,
    textSize = "base",
    color = "#000",
    className,
    hitSlop = 8,
    isArrow = true,
    disabled = false,
}: IconButtonWithTextProps) {
    return (
        <Pressable
            onPress={onPress}
            hitSlop={hitSlop}
            disabled={disabled}
            className={`flex-row justify-between gap-3 items-center border-2 border-gray-300 rounded-2xl bg-gray-100 py-4 px-5 ${className}`}
        >
            <View className="w-10 flex justify-center items-center">
                {icon}
            </View>
            {text && (
                <Text className={`text-${textSize} font-reano-semibold mr-auto`}>
                    {text}
                </Text>
            )}
            {isArrow && (
                <ReanoIcon name="arrow-right" size={size} color={color} />
            )}
        </Pressable>
    );
}
