import { View } from "react-native";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type Props = {
    title: string;
    description: string;
};

export default function WishlistEmptyState({ title, description }: Props) {
    return (
        <View className="flex-1 items-center p-8">
            <View className="border-2 border-gray-300 rounded-2xl p-8 w-full">
                <Heading size="lg" className="mb-2">
                    {title}
                </Heading>
                <Text className="text-gray-500">{description}</Text>
            </View>
        </View>
    );
}
