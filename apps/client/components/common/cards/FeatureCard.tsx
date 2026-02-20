import { Pressable } from "react-native";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type FeatureCardProps = {
    heading: string;
    subtext: string;
    onPress?: () => void;
};

export default function FeatureCard({
    heading,
    subtext,
    onPress,
}: FeatureCardProps) {
    return (
        <Pressable onPress={onPress}>
            <Box className="bg-gray-200 rounded-2xl p-6 justify-end min-h-48">
                <Heading size="xl">{heading}</Heading>
                <Text size="sm" className="text-gray-600 mt-1">
                    {subtext}
                </Text>
            </Box>
        </Pressable>
    );
}
