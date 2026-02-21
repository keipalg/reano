import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";

export default function FilterCheckbox({
    checked,
    variant = "orange",
}: {
    checked: boolean;
    variant?: "orange" | "gray";
}) {
    const checkedBg =
        variant === "orange"
            ? "bg-orange-600 border-orange-600"
            : "bg-gray-400 border-gray-400";

    return (
        <View
            className={`w-5 h-5 rounded border items-center justify-center ${
                checked ? checkedBg : "bg-white border-gray-300"
            }`}
        >
            {checked ? (
                <Ionicons name="checkmark" size={13} color="#fff" />
            ) : null}
        </View>
    );
}
