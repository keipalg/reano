import { Box } from "@/components/ui/box";
import { Image } from "@/components/ui/image";
import { Text } from "@/components/ui/text";
import { Pressable } from "react-native";

export type ThumbnailCardProps = {
    imageUrl?: string;
    link?: string;
    title: string;
    onPress?: () => void;
    onLongPress?: () => void;
};

const ThumbnailCard = ({
    imageUrl,
    title,
    onPress,
    onLongPress,
}: ThumbnailCardProps) => {
    return (
        <Pressable
            onPress={onPress}
            onLongPress={onLongPress}
            className="w-full"
        >
            <Box
                className="w-full bg-gray-200 rounded-xl overflow-hidden relative"
                style={{ aspectRatio: 98 / 111 }}
            >
                <Image
                    source={
                        imageUrl
                            ? imageUrl
                            : require("/assets/images/splash-icon.png")
                    }
                    alt="Sample Image"
                    className="w-full h-full object-cover"
                ></Image>
                <Box className="absolute bottom-0 left-0 right-0 p-2">
                    <Text className="">{title}</Text>
                </Box>
            </Box>
        </Pressable>
    );
};

export default ThumbnailCard;
