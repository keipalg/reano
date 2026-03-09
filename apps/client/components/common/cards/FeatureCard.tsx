import ButtonSmall from "@/components/common/button/ButtonSmall";
import { Text } from "@/components/ui/text";
import { Image, ImageSourcePropType, Pressable } from "react-native";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";

type FeatureCardProps = {
    description?: string;
    subtext?: string;
    buttonLabel?: string;
    onPress?: () => void;
    image?: ImageSourcePropType;
};

export default function FeatureCard({
    description,
    subtext,
    buttonLabel = "START",
    onPress,
    image,
}: FeatureCardProps) {
    return (
        <Pressable onPress={onPress}>
            {image && (
                <Image
                    source={image}
                    resizeMode="cover"
                    className="w-full rounded-2xl h-48"
                />
            )}
            <HStack className="items-center justify-between py-3">
                <VStack space="xs">
                    {description && (
                        <Text className="text-base font-medium text-reano-neutral-100">
                            {description}
                        </Text>
                    )}
                    {subtext && (
                        <Text className="text-xs text-gray-500">{subtext}</Text>
                    )}
                </VStack>
                <ButtonSmall onPress={onPress}>{buttonLabel}</ButtonSmall>
            </HStack>
        </Pressable>
    );
}
