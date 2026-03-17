import { Box } from "@/components/ui/box";
import { Image } from "@/components/ui/image";
import { Text } from "@/components/ui/text";
import { Pressable } from "react-native";
import Svg, {
    Defs,
    Rect,
    Stop,
    LinearGradient as SvgLinearGradient,
} from "react-native-svg";

export type ThumbnailCardProps = {
    imageUrl?: string;
    link?: string;
    title?: string;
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
        <Pressable onPress={onPress} onLongPress={onLongPress}>
            {({ pressed }) => (
                <Box
                    className="w-full bg-gray-200 rounded-xl overflow-hidden relative  border-2 border-reano-neutral-20"
                    style={{
                        aspectRatio: 98 / 111,
                        opacity: pressed ? 0.5 : 1,
                    }}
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
                    {title && (
                        <Box className="absolute bottom-0 left-0 right-0 pt-4 px-2 pb-2">
                            <Svg
                                style={{
                                    position: "absolute",
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                }}
                                pointerEvents="none"
                            >
                                <Defs>
                                    <SvgLinearGradient
                                        id="fade"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <Stop
                                            offset="0"
                                            stopColor="white"
                                            stopOpacity="0"
                                        />
                                        <Stop
                                            offset="0.5"
                                            stopColor="white"
                                            stopOpacity="0.95"
                                        />
                                    </SvgLinearGradient>
                                </Defs>
                                <Rect
                                    width="100%"
                                    height="100%"
                                    fill="url(#fade)"
                                />
                            </Svg>
                            <Text className="text-reano-body-secondary-medium text-left">
                                {title}
                            </Text>
                        </Box>
                    )}
                </Box>
            )}
        </Pressable>
    );
};

export default ThumbnailCard;
