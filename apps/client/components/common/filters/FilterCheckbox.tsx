import { View } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

export default function FilterCheckbox({
    checked,
    variant = "orange",
}: {
    checked: boolean;
    variant?: "orange" | "gray";
}) {
    const checkedBg = variant === "orange" ? "#CC5D28" : "#9CA3AF";

    return (
        <View
            style={{
                width: 21,
                height: 21,
                flexShrink: 0,
                borderRadius: 4,
                borderWidth: 2,
                borderColor: checked ? checkedBg : "#DEDEDE",
                backgroundColor: checked ? checkedBg : "#F4F4F4",
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            {checked ? <ReanoIcon name="check" size={13} color="#fff" /> : null}
        </View>
    );
}
