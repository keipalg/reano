import {
    TouchableOpacity,
    View,
    Image,
    type ImageSourcePropType,
} from "react-native";
import { Text } from "@/components/ui/text";

type RoomTypeCardProps = {
    name: string;
    imageSource?: ImageSourcePropType;
    imageScale?: number;
    imageOffsetY?: number;
    onPress: () => void;
};

export default function RoomTypeCard({
    name,
    imageSource,
    imageScale = 1,
    imageOffsetY = 0,
    onPress,
}: RoomTypeCardProps) {
    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.6}
            style={{
                flex: 1,
                aspectRatio: 1,
                alignItems: "center",
                paddingBottom: 4,
            }}
        >
            <View
                className="flex-1 w-full rounded-lg bg-white overflow-hidden"
                style={{ marginBottom: 2 }}
            >
                {imageSource ? (
                    <Image
                        source={imageSource}
                        className="w-full h-full"
                        resizeMode="contain"
                        style={{
                            transform: [
                                { scale: imageScale },
                                { translateY: imageOffsetY },
                            ],
                        }}
                    />
                ) : (
                    <View className="w-full h-full bg-gray-200" />
                )}
            </View>
            <Text
                className="text-center text-reano-body-secondary-regular text-reano-neutral-100"
                style={{ fontFamily: "RethinkSans_400Regular" }}
            >
                {name}
            </Text>
        </TouchableOpacity>
    );
}
