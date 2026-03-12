import ButtonSmall from "@/components/common/button/ButtonSmall";
import { Text } from "@/components/ui/text";
import {
    Image,
    type ImageSourcePropType,
    TouchableOpacity,
} from "react-native";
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
        <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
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
                        <Text
                            className="text-reano-body-primary text-reano-neutral-100"
                            style={{ fontFamily: "RethinkSans_500Medium" }}
                        >
                            {description}
                        </Text>
                    )}
                    {subtext && (
                        <Text
                            className="text-reano-body-tertiary text-reano-neutral-100"
                            style={{ fontFamily: "RethinkSans_400Regular" }}
                        >
                            {subtext}
                        </Text>
                    )}
                </VStack>
                <ButtonSmall onPress={onPress}>{buttonLabel}</ButtonSmall>
            </HStack>
        </TouchableOpacity>
    );
}
