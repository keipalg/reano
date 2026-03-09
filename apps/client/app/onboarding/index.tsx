import { useState, useEffect, useRef } from "react";
import { ScrollView, View, Dimensions, Pressable, NativeSyntheticEvent, NativeScrollEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useOnboardingStore } from "@/store/onboardingStore";
import { Text } from "@/components/ui/text";
import ReanoLogoColored from "@/components/common/ReanoLogoColored";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import DotsIndicator from "@/components/onboarding/DotsIndicator";
import SplashScreen from "@/components/onboarding/SplashScreen";
import Step1 from "@/components/onboarding/Step1";
import Step2 from "@/components/onboarding/Step2";
import Step3 from "@/components/onboarding/Step3";

const TOTAL_STEPS = 3;
const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function Onboarding() {
    const [showSplash, setShowSplash] = useState(true);
    const [slideIndex, setSlideIndex] = useState(0); // 0-indexed within steps
    const scrollRef = useRef<ScrollView>(null);
    const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
    const router = useRouter();

    useEffect(() => {
        const timer = setTimeout(() => setShowSplash(false), 2000);
        return () => clearTimeout(timer);
    }, []);

    const handleComplete = () => {
        completeOnboarding();
        router.replace("/auth/signup");
    };

    const handleNext = () => {
        const next = slideIndex + 1;
        scrollRef.current?.scrollTo({ x: next * SCREEN_WIDTH, animated: true });
        setSlideIndex(next);
    };

    const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
        setSlideIndex(index);
    };

    if (showSplash) return <SplashScreen />;

    const isLastStep = slideIndex === TOTAL_STEPS - 1;

    return (
        <SafeAreaView className="flex-1 bg-white" edges={["top", "bottom"]}>
            {/* Header */}
            <View className="items-center py-4">
                <ReanoLogoColored />
            </View>

            {/* Swipeable steps */}
            <ScrollView
                ref={scrollRef}
                horizontal
                pagingEnabled
                scrollEnabled={true}
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleScroll}
                style={{ flex: 1 }}
            >
                <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                    <Step1 />
                </View>
                <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                    <Step2 />
                </View>
                <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                    <Step3 />
                </View>
            </ScrollView>

            {/* CTA on last step */}
            {isLastStep && (
                <View className="px-8 pt-4">
                    <PrimaryButton onPress={handleComplete}>
                        Let&apos;s Get Started
                    </PrimaryButton>
                </View>
            )}

            {/* Bottom nav: Skip | Dots | Next */}
            <View className="flex-row items-center justify-between px-8 py-5">
                <Pressable onPress={handleComplete} hitSlop={8}>
                    <Text size="sm" className="text-typography-500">Skip</Text>
                </Pressable>

                <DotsIndicator total={TOTAL_STEPS} activeIndex={slideIndex} />

                {isLastStep ? (
                    <View style={{ width: 36 }} />
                ) : (
                    <Pressable onPress={handleNext} hitSlop={8}>
                        <Text size="sm" className="text-typography-900 font-medium">Next</Text>
                    </Pressable>
                )}
            </View>
        </SafeAreaView>
    );
}
