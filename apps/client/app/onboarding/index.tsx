import { useState, useEffect, useRef } from "react";
import { ScrollView, View, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { useOnboardingStore } from "@/store/onboardingStore";
import SplashScreen from "@/components/onboarding/SplashScreen";
import Step1 from "@/components/onboarding/Step1";
import Step2 from "@/components/onboarding/Step2";
import Step3 from "@/components/onboarding/Step3";
import Step4 from "@/components/onboarding/Step4";

const TOTAL_DOTS = 4;
const { width: SCREEN_WIDTH } = Dimensions.get("window");

// step 0 = splash (auto-advances), steps 1–4 = onboarding slides
export default function Onboarding() {
    const [step, setStep] = useState(0);
    const scrollRef = useRef<ScrollView>(null);
    const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
    const router = useRouter();

    useEffect(() => {
        if (step === 0) {
            const timer = setTimeout(() => setStep(1), 2000);
            return () => clearTimeout(timer);
        }
    }, [step]);

    const next = () => {
        const nextPage = step; // step 1 is on page 0, so next page = step (0-indexed)
        scrollRef.current?.scrollTo({
            x: nextPage * SCREEN_WIDTH,
            animated: true,
        });
        setStep((s) => s + 1);
    };

    if (step === 0) return <SplashScreen />;

    return (
        <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1 }}
        >
            <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                <Step1 onNext={next} dotIndex={0} totalDots={TOTAL_DOTS} />
            </View>
            <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                <Step2 onNext={next} dotIndex={1} totalDots={TOTAL_DOTS} />
            </View>
            <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                <Step3 onNext={next} dotIndex={2} totalDots={TOTAL_DOTS} />
            </View>
            <View style={{ width: SCREEN_WIDTH, flex: 1 }}>
                <Step4
                    onNext={() => {
                        completeOnboarding();
                        router.replace("/auth/signup");
                    }}
                    dotIndex={3}
                    totalDots={TOTAL_DOTS}
                />
            </View>
        </ScrollView>
    );
}
