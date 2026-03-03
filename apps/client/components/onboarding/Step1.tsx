import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import SecondaryButton from "@/components/common/button/SecondaryButton";
import DotsIndicator from "./DotsIndicator";

type Props = {
    onNext: () => void;
    dotIndex: number;
    totalDots: number;
};

// TODO: Replace top placeholder with actual image asset
export default function Step1({ onNext, dotIndex, totalDots }: Props) {
    return (
        <View className="flex-1 bg-white">
            {/* Top half: image */}
            <View className="flex-1 bg-gray-200" />

            {/* Bottom half: text + button */}
            <SafeAreaView
                edges={["bottom"]}
                className="bg-white px-8 pt-6 pb-4 gap-5"
            >
                <DotsIndicator total={totalDots} activeIndex={dotIndex} />
                <Heading size="2xl" className="text-typography-900 text-center">
                    Your dream room{"\n"}starts here
                </Heading>
                <Text
                    size="sm"
                    className="text-typography-500 text-center leading-relaxed"
                >
                    Upload your inspiration photos and Reano will extract your
                    personal style and color palette - or choose from curated
                    preset styles to get started.
                </Text>
                <SecondaryButton onPress={onNext}>Next</SecondaryButton>
            </SafeAreaView>
        </View>
    );
}
