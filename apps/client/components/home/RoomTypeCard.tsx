import { Pressable, View, Image, type ImageSourcePropType } from "react-native";
import { Text } from "@/components/ui/text";

type RoomTypeCardProps = {
    name: string;
    imageSource?: ImageSourcePropType;
    onPress: () => void;
};

export default function RoomTypeCard({
    name,
    imageSource,
    onPress,
}: RoomTypeCardProps) {
    return (
        <Pressable onPress={onPress} className="flex-1 items-center pb-3">
            <View className="w-full aspect-square rounded-lg bg-gray-100 overflow-hidden mb-1">
                {imageSource ? (
                    <Image
                        source={imageSource}
                        className="w-full h-full"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="w-full h-full bg-gray-200" />
                )}
            </View>
            <Text size="xs" className="text-center text-gray-700">
                {name}
            </Text>
        </Pressable>
    );
}
