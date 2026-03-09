import { Pressable } from "react-native";

import {
    ReanoIcon,
    type ReanoIconName,
} from "@/components/common/icons/ReanoIcon";
import { Text } from "@/components/ui/text";
import { reanoColors } from "@/constants/colors";

type OutlinedIconButtonProps = {
    icon: ReanoIconName;
    label: string;
    onPress: () => void;
    active?: boolean;
    className?: string;
};

export function OutlinedIconButton({
    icon,
    label,
    onPress,
    active = false,
    className = "",
}: OutlinedIconButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center justify-center gap-6 rounded-xl border-2 border-reano-neutral-50 py-3 px-4 ${
                active ? "bg-reano-neutral-20" : "bg-white"
            } ${className}`}
        >
            <ReanoIcon name={icon} size={24} color={reanoColors.neutral[100]} />
            <Text className="font-semibold text-sm">{label}</Text>
        </Pressable>
    );
}
