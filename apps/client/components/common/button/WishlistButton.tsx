import { Pressable, View } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";

type WishlistButtonProps = {
    isInWishList: boolean;
    onPress: () => void;
    variant?: "secondary" | "primary";
};

export function WishlistButton({ isInWishList, onPress, variant = "secondary" }: WishlistButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            className="items-center justify-center rounded-xl"
            style={{ width: 48, height: 48 }}
        >
            {({ pressed }) => {
                const state = pressed ? "pressed" : "default";

                const bgColor = variant === "primary"
                    ? pressed ? reanoColors.neutral[20] : reanoColors.neutral[100]
                    : pressed ? reanoColors.main[0] : reanoColors.neutral[0];

                const borderWidth = variant === "primary" ? 0 : pressed ? 0 : 2;

                const borderColor = pressed ? "transparent" : reanoColors.neutral[100];

                const iconColor = variant === "primary"
                    ? pressed ? reanoColors.neutral[100] : reanoColors.neutral[0]
                    : reanoColors.neutral[100];

                const hasShadow = state === "pressed";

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
                        <ReanoIcon
                            name={isInWishList ? "check" : "add-list"}
                            size={24}
                            color={iconColor}
                        />
                    </>
                );
            }}
        </Pressable>
    );
}
