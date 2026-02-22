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
        <View className="border-t border-gray-200 bg-white p-4 flex-row justify-between items-center">
            <Text bold>Total Estimated Cost</Text>
            <Text bold>C${total.toFixed(2)}</Text>
        </View>
    );
}
