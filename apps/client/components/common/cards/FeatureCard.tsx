import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { ImageBackground, ImageSourcePropType, Pressable } from "react-native";

type FeatureCardProps = {
    heading?: string;
    subtext?: string;
    onPress?: () => void;
    image?: ImageSourcePropType;
};

export default function FeatureCard({
    heading,
    subtext,
    onPress,
    image,
}: FeatureCardProps) {
    return (
        <Pressable onPress={onPress}>
            <ImageBackground
                source={image}
                resizeMode="cover"
                className="bg-gray-200 rounded-2xl overflow-hidden p-6 justify-end min-h-48"
            >
                {heading && <Heading size="xl">{heading}</Heading>}
                {subtext && (
                    <Text size="sm" className="text-gray-600 mt-1">
                        {subtext}
                    </Text>
                )}
            </ImageBackground>
        </Pressable>
    );
}
