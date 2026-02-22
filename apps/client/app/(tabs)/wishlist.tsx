import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import IconButton from "@/components/common/button/IconButton";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { useAuthStore } from "@/store/authStore";
import { fetchWishList, removeFromWishList } from "@/utils/wishlistApi";

export default function WishList() {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["wishlist"],
        queryFn: () => fetchWishList(token!),
        enabled: !!token,
    });

    const removeMutation = useMutation({
        mutationFn: (id: string) => removeFromWishList(token!, id),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    });

    const items = data?.items ?? [];

    return (
        <SafeAreaView className="flex-1 bg-white">
            <Heading className="px-4 pt-4 pb-2">Wish List</Heading>
            {isLoading ? (
                <View className="flex-1 items-center justify-center">
                    <Text>Loading...</Text>
                </View>
            ) : items.length === 0 ? (
                <View className="flex-1 items-center justify-center">
                    <Text className="text-gray-400">
                        Your wish list is empty.
                    </Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
                    {items.map((item) => (
                        <View
                            key={item.id}
                            className="flex-row items-center px-4 py-3 border-b border-gray-100"
                        >
                            <View className="flex-1">
                                <Text bold>
                                    {item.furnitureName ?? item.skuName}
                                </Text>
                                {item.skuName && item.furnitureName ? (
                                    <Text size="sm" className="text-gray-500">
                                        {item.skuName}
                                    </Text>
                                ) : null}
                                {item.skuPrice ? (
                                    <Text size="sm">
                                        C$
                                        {parseFloat(item.skuPrice).toFixed(2)}
                                    </Text>
                                ) : null}
                                {item.brandName ? (
                                    <Text size="xs" className="text-gray-400">
                                        {item.brandName}
                                        {item.retailerName
                                            ? ` · ${item.retailerName}`
                                            : ""}
                                    </Text>
                                ) : null}
                            </View>
                            <IconButton
                                name="trash-outline"
                                onPress={() => removeMutation.mutate(item.id)}
                                size={20}
                                color="#f97316"
                                className="p-2"
                            />
                        </View>
                    ))}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}
