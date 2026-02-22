import { FlatList } from "react-native";
import WishlistEmptyState from "./WishlistEmptyState";
import WishlistItemCard, { type WishlistItem } from "./WishlistItemCard";

type Props = {
    items: WishlistItem[];
    onIncrement?: (id: string) => void;
    onDecrement?: (id: string) => void;
    showStepper?: boolean;
    emptyTitle: string;
    emptyDescription: string;
};

export default function WishlistItemList({
    items,
    onIncrement,
    onDecrement,
    showStepper = true,
    emptyTitle,
    emptyDescription,
}: Props) {
    if (items.length === 0) {
        return (
            <WishlistEmptyState title={emptyTitle} description={emptyDescription} />
        );
    }

    return (
        <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
                paddingTop: 24,
                paddingHorizontal: 16,
            }}
            bounces={false}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
                <WishlistItemCard
                    item={item}
                    onPress={() => console.log("TODO: open item detail", item.id)}
                    onIncrement={() => onIncrement?.(item.id)}
                    onDecrement={() => onDecrement?.(item.id)}
                    showStepper={showStepper}
                />
            )}
        />
    );
}
