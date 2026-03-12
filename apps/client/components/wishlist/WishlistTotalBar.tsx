import { View } from "react-native";
import { Text } from "@/components/ui/text";
import type { WishlistItem } from "./WishlistItemCard";

type Props = {
    items: WishlistItem[];
};

export default function WishlistTotalBar({ items }: Props) {
    const total = items.reduce((sum, item) => {
        if (!item.skuPrice) return sum;
        return sum + parseFloat(item.skuPrice) * (item.quantity ?? 1);
    }, 0);

    return (
        <View className="mx-4 border-t-2 border-black bg-white py-5 flex-row justify-between items-center">
            <Text
                className="text-reano-body-primary text-reano-neutral-100"
                style={{ fontFamily: "RethinkSans_500Medium" }}
            >
                Total Estimated Cost
            </Text>
            <Text
                className="text-reano-body-primary  text-reano-neutral-100"
                style={{ fontFamily: "RethinkSans_600SemiBold" }}
            >
                C$
                {total.toLocaleString("en-CA", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })}
            </Text>
        </View>
    );
}
