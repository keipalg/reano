import recolouringCard from "@/assets/images/recolouring-card.webp";
import FeatureCard from "@/components/common/cards/FeatureCard";
import InfoIcon from "@/components/common/InfoIcon";
import RoomTypeGrid from "@/components/home/RoomTypeGrid";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useSpotlightTarget } from "@/hooks/useSpotlightTarget";
import { useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Index() {
    const name = useAuthStore((state) => state.user?.name);
    const router = useRouter();
    const scrollViewRef = useRef<ScrollView>(null);
    const hasSeenHomeTip = useOnboardingStore((s) => s.hasSeenHomeTip);
    const markHomeTipSeen = useOnboardingStore((s) => s.markHomeTipSeen);

    const { ref: roomGridRef, trigger: showRoomTooltip } = useSpotlightTarget(
        {
            title: "Begin with Your Room",
            text: "See how furniture looks and fits in your real space using Augmented Reality.",
        },
        { borderRadius: 8 },
    );

    const { ref: recolouringCardRef, trigger: showRecolouringTooltip } =
        useSpotlightTarget(
            {
                title: "Explore Colour Options",
                text: "Experiment with wall colours and\npreview changes instantly through\nyour camera.",
            },
            {
                borderRadius: 8,
                spotlightPadding: 12,
                tooltipPosition: "above",
                tooltipWidth: 240,
                beforeShow: () =>
                    new Promise((resolve) => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                        setTimeout(resolve, 400);
                    }),
            },
        );

    // Auto-show once for new users; returning users use the info button
    useEffect(() => {
        if (hasSeenHomeTip) return;
        const timer = setTimeout(() => {
            showRoomTooltip();
            markHomeTipSeen();
        }, 500);
        return () => clearTimeout(timer);
    }, [hasSeenHomeTip, showRoomTooltip, markHomeTipSeen]);

    return (
        <SafeAreaView edges={["top"]} className="flex-1 pt-3 bg-white">
            <ScrollView
                ref={scrollViewRef}
                contentContainerStyle={{
                    paddingHorizontal: 32,
                    paddingBottom: 16,
                }}
                showsVerticalScrollIndicator={false}
            >
                <Text className="text-reano-body-primary">Welcome {name} </Text>

                {/* Heading row with info button to re-trigger the tooltip */}
                <HStack space="xs" className="items-center mb-4">
                    <Heading className="text-2xl font-bold">
                        Create your style in AR
                    </Heading>
                    <Pressable onPress={showRoomTooltip} hitSlop={8}>
                        <InfoIcon />
                    </Pressable>
                </HStack>

                {/* Room grid — spotlight target */}
                <View ref={roomGridRef} collapsable={false} className="mb-8">
                    <Heading
                        className="mb-3 text-reano-h2 text-reano-neutral-100"
                        style={{ fontFamily: "RethinkSans_700Bold" }}
                    >
                        Start by selecting your room
                    </Heading>
                    <RoomTypeGrid />
                </View>

                <VStack
                    ref={recolouringCardRef}
                    collapsable={false}
                    space="sm"
                    className="mb-4"
                >
                    <HStack space="xs" className="items-center mb-1">
                        <Heading
                            className="text-reano-h2 text-reano-neutral-100"
                            style={{ fontFamily: "RethinkSans_700Bold" }}
                        >
                            Recolour your space
                        </Heading>
                        <Pressable onPress={showRecolouringTooltip} hitSlop={8}>
                            <InfoIcon />
                        </Pressable>
                    </HStack>
                    <FeatureCard
                        onPress={() => router.push("/recolouring")}
                        image={recolouringCard}
                        description="Try new colours"
                        subtext="Change colours in your space instantly"
                        buttonLabel="START"
                    />
                </VStack>
            </ScrollView>
        </SafeAreaView>
    );
}
