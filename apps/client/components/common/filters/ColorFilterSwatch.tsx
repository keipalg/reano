import { Pressable, View } from "react-native";

export default function ColorFilterSwatch({
    color,
    selected = false,
    onPress,
}: {
    color: string;
    selected?: boolean;
    onPress?: () => void;
}) {
    return (
        <Pressable onPress={onPress} hitSlop={8}>
            <View
                style={{ backgroundColor: color }}
                className={`w-8 h-8 rounded-full ${
                    selected
                        ? "border-2 border-black"
                        : "border border-gray-200"
                }`}
            />
        </Pressable>
    );
}
