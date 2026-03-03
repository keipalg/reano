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

// TODO: Replace top placeholder with GIF asset via expo-image:
//   import { Image } from "expo-image";
//   <Image source={require("@/assets/onboarding/ar-demo.gif")} className="flex-1" contentFit="cover" />
export default function Step2({ onNext, dotIndex, totalDots }: Props) {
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
                    See furniture in your{"\n"}real room
                </Heading>
                <Text
                    size="sm"
                    className="text-typography-500 text-center leading-relaxed"
                >
                    Get personalized furniture recommendations, based on your
                    style, then place them in your space using AR to see how
                    exactly they'll look.
                </Text>
                <SecondaryButton onPress={onNext}>Next</SecondaryButton>
            </SafeAreaView>
        </View>
    );
}
