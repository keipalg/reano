import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import DotsIndicator from "./DotsIndicator";

type Props = {
    onNext: () => void;
    dotIndex: number;
    totalDots: number;
};

// TODO: Replace placeholder circle with actual step-by-step process image/animation
export default function Step4({ onNext, dotIndex, totalDots }: Props) {
    return (
        <SafeAreaView className="flex-1 bg-white">
            <View className="flex-1 justify-center">
                <View className="px-8 gap-5 items-center">
                    <Heading
                        size="2xl"
                        className="text-typography-900 text-center"
                    >
                        Step by step{"\n"}process image
                    </Heading>
                    <Text
                        size="sm"
                        className="text-typography-500 text-center leading-relaxed"
                    >
                        {/* TODO: Add real description */}
                        lorem ipsum
                    </Text>
                </View>
            </View>

            <View className="px-8 pb-8 gap-5">
                <DotsIndicator total={totalDots} activeIndex={dotIndex} />
                <PrimaryButton onPress={onNext}>
                    Let&apos;s Get Started
                </PrimaryButton>
            </View>
        </SafeAreaView>
    );
}
