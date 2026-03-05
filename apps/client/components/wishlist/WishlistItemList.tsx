import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useRef } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import ReanimatedSwipeable, {
    type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import EmptyState from "@/components/common/EmptyState";
import WishlistItemCard, { type WishlistItem } from "./WishlistItemCard";

type Props = {
    items: WishlistItem[];
    onIncrement?: (id: string) => void;
    onDecrement?: (id: string) => void;
    showStepper?: boolean;
    emptyTitle: string;
    emptyDescription: string;
    onSwipeRight?: (id: string) => void;
    onSwipeLeft?: (id: string) => void;
    rightActionColor?: string;
    rightActionIcon?: string;
    rightActionLabel?: string;
};

type SwipeableCardProps = {
    item: WishlistItem;
    onIncrement?: () => void;
    onDecrement?: () => void;
    showStepper?: boolean;
    onSwipeRight?: (id: string) => void;
    onSwipeLeft?: (id: string) => void;
    rightActionColor: string;
    rightActionIcon: string;
    rightActionLabel: string;
};

function SwipeableWishlistCard({
    item,
    onIncrement,
    onDecrement,
    showStepper,
    onSwipeRight,
    onSwipeLeft,
    rightActionColor,
    rightActionIcon,
    rightActionLabel,
}: SwipeableCardProps) {
    const router = useRouter();
    const swipeableRef = useRef<SwipeableMethods>(null);

    return (
        <ReanimatedSwipeable
            ref={swipeableRef}
            friction={2}
            overshootFriction={8}
            leftThreshold={60}
            rightThreshold={60}
            renderLeftActions={
                onSwipeRight
                    ? () => (
                          <View
                              style={[
                                  styles.action,
                                  { backgroundColor: rightActionColor },
                              ]}
                          >
                              <Ionicons
                                  name={rightActionIcon as any}
                                  size={28}
                                  color="white"
                              />
                              <Text style={styles.actionLabel}>
                                  {rightActionLabel}
                              </Text>
                          </View>
                      )
                    : undefined
            }
            renderRightActions={
                onSwipeLeft
                    ? () => (
                          <View
                              style={[
                                  styles.action,
                                  { backgroundColor: "#dc2626" },
                              ]}
                          >
                              <Ionicons name="trash" size={28} color="white" />
                              <Text style={styles.actionLabel}>Delete</Text>
                          </View>
                      )
                    : undefined
            }
            onSwipeableOpen={(direction) => {
                if (direction === "right") {
                    onSwipeRight?.(item.id);
                } else {
                    onSwipeLeft?.(item.id);
                }
                setTimeout(() => swipeableRef.current?.close(), 400);
            }}
        >
            <WishlistItemCard
                item={item}
                onPress={
                    item.skuId
                        ? () => router.push(`/wishlist/${item.skuId}`)
                        : undefined
                }
                onIncrement={onIncrement ?? (() => {})}
                onDecrement={onDecrement ?? (() => {})}
                showStepper={showStepper}
            />
        </ReanimatedSwipeable>
    );
}

const styles = StyleSheet.create({
    action: {
        width: 80,
        borderRadius: 16,
        marginBottom: 12,
        justifyContent: "center",
        alignItems: "center",
        gap: 4,
    },
    actionLabel: {
        color: "white",
        fontSize: 11,
        fontWeight: "600",
    },
});

export default function WishlistItemList({
    items,
    onIncrement,
    onDecrement,
    showStepper = true,
    emptyTitle,
    emptyDescription,
    onSwipeRight,
    onSwipeLeft,
    rightActionColor = "#16a34a",
    rightActionIcon = "checkmark-circle",
    rightActionLabel = "Bought",
}: Props) {
    if (items.length === 0) {
        return (
            <View className="px-5 pt-4">
                <EmptyState title={emptyTitle} description={emptyDescription} />
            </View>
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
                <SwipeableWishlistCard
                    item={item}
                    onIncrement={() => onIncrement?.(item.id)}
                    onDecrement={() => onDecrement?.(item.id)}
                    showStepper={showStepper}
                    onSwipeRight={onSwipeRight}
                    onSwipeLeft={onSwipeLeft}
                    rightActionColor={rightActionColor}
                    rightActionIcon={rightActionIcon}
                    rightActionLabel={rightActionLabel}
                />
            )}
        />
    );
}
