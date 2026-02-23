import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { View } from "react-native";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import BackButton from "@/components/common/button/BackButton";
import { StyleBoardTopTab } from "@/components/styleBoard/styleBoardTopTab";
import WishlistTotalBar from "@/components/wishlist/WishlistTotalBar";
import { Spinner } from "@/components/ui/spinner";
import WishlistEmptyState from "@/components/wishlist/WishlistEmptyState";
import WishlistItemList from "@/components/wishlist/WishlistItemList";
import { useWishlist } from "@/hooks/wishlist/useWishlist";

const Tab = createMaterialTopTabNavigator();

export default function WishList() {
    const { top } = useSafeAreaInsets();
    const {
        isPending,
        isEmpty,
        pendingItems,
        boughtItems,
        updateQuantity,
        updateStatus,
        removeItem,
    } = useWishlist();

    return (
        <SafeAreaView className="flex-1" edges={["left", "right"]}>
            <BackButton />

            <View style={{ paddingTop: top + 68 }} className="flex-1">
                {isPending ? (
                    <View className="flex-1 items-center justify-center px-4">
                        <Spinner size="large" />
                    </View>
                ) : isEmpty ? (
                    <WishlistEmptyState
                        title="Make a Wishlist"
                        description="Items will appear here after you select furniture for purchase in the AR screen."
                    />
                ) : (
                    <Tab.Navigator
                        tabBar={(props) => (
                            <View className="px-4">
                                <StyleBoardTopTab {...props} />
                            </View>
                        )}
                        // Disabled because each card has its own swipe actions that conflict with the tab swipe gesture
                        screenOptions={{ swipeEnabled: false }}
                    >
                        <Tab.Screen name="Wish List">
                            {() => (
                                <View className="flex-1">
                                    <WishlistItemList
                                        items={pendingItems}
                                        onIncrement={(id) =>
                                            updateQuantity({
                                                id,
                                                action: "increment",
                                            })
                                        }
                                        onDecrement={(id) =>
                                            updateQuantity({
                                                id,
                                                action: "decrement",
                                            })
                                        }
                                        onSwipeRight={(id) =>
                                            updateStatus({
                                                id,
                                                status: "bought",
                                            })
                                        }
                                        onSwipeLeft={(id) => removeItem(id)}
                                        rightActionColor="#16a34a"
                                        rightActionIcon="checkmark-circle"
                                        rightActionLabel="Bought"
                                        emptyTitle="Make a Wishlist"
                                        emptyDescription="Items will appear here after you select furniture for purchase in the AR screen."
                                    />
                                    {pendingItems.length > 0 && (
                                        <WishlistTotalBar
                                            items={pendingItems}
                                        />
                                    )}
                                </View>
                            )}
                        </Tab.Screen>
                        <Tab.Screen name="Purchased">
                            {() => (
                                <WishlistItemList
                                    items={boughtItems}
                                    showStepper={false}
                                    onSwipeRight={(id) =>
                                        updateStatus({
                                            id,
                                            status: "pending",
                                        })
                                    }
                                    onSwipeLeft={(id) => removeItem(id)}
                                    rightActionColor="#2563eb"
                                    rightActionIcon="refresh"
                                    rightActionLabel="To Buy"
                                    emptyTitle="Make a Purchased List"
                                    emptyDescription="Items marked as purchased will appear here."
                                />
                            )}
                        </Tab.Screen>
                    </Tab.Navigator>
                )}
            </View>
        </SafeAreaView>
    );
}
