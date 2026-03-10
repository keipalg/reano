import { useRouter } from "expo-router";
import { useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import ReanimatedSwipeable, {
    type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import EmptyState from "@/components/common/EmptyState";
import {
    ReanoIcon,
    type ReanoIconName,
} from "@/components/common/icons/ReanoIcon";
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
    swipeRightIcon?: ReanoIconName;
    swipeRightIconColor?: string;
    swipeRightBgColor?: string;
};

type SwipeableCardProps = {
    item: WishlistItem;
    onIncrement?: () => void;
    onDecrement?: () => void;
    showStepper?: boolean;
    onSwipeRight?: (id: string) => void;
    onSwipeLeft?: (id: string) => void;
    swipeRightIcon: ReanoIconName;
    swipeRightIconColor: string;
    swipeRightBgColor: string;
};

function SwipeableWishlistCard({
    item,
    onIncrement,
    onDecrement,
    showStepper,
    onSwipeRight,
    onSwipeLeft,
    swipeRightIcon,
    swipeRightIconColor,
    swipeRightBgColor,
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
                                  styles.leftActionContainer,
                                  { backgroundColor: swipeRightBgColor },
                              ]}
                          >
                              <ReanoIcon
                                  name={swipeRightIcon}
                                  size={24}
                                  color={swipeRightIconColor}
                              />
                          </View>
                      )
                    : undefined
            }
            renderRightActions={
                onSwipeLeft
                    ? () => (
                          <View style={styles.rightActionContainer}>
                              <ReanoIcon
                                  name="delete"
                                  size={24}
                                  color="#C90016"
                              />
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
    leftActionContainer: {
        flex: 1,
        flexDirection: "row",
        marginBottom: 12,
        borderTopLeftRadius: 8,
        borderBottomLeftRadius: 8,
        justifyContent: "flex-start",
        alignItems: "center",
        paddingHorizontal: 28,
    },
    rightActionContainer: {
        flex: 1,
        flexDirection: "row",
        backgroundColor: "#FAE6E8",
        marginBottom: 12,
        borderTopRightRadius: 8,
        borderBottomRightRadius: 8,
        justifyContent: "flex-end",
        alignItems: "center",
        paddingHorizontal: 28,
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
    swipeRightIcon = "check",
    swipeRightIconColor = "#408F45",
    swipeRightBgColor = "#ecf4ec",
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
                paddingTop: 18,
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
                    swipeRightIcon={swipeRightIcon}
                    swipeRightIconColor={swipeRightIconColor}
                    swipeRightBgColor={swipeRightBgColor}
                />
            )}
        />
    );
}
