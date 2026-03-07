import { Pressable } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

type WishlistButtonProps = {
    isInWishList: boolean;
    onPress: () => void;
};

export function WishlistButton({ isInWishList, onPress }: WishlistButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`items-center justify-center rounded-lg p-[10px] border-2 border-solid ${
                isInWishList ? "bg-reano-neutral-100" : "bg-reano-neutral-20"
            }`}
        >
            <ReanoIcon
                name="add-list"
                size={24}
                color={isInWishList ? "#ffffff" : "#262626"}
            />
        </Pressable>
    );
}
