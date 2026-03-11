import recolouringCard from "@/assets/images/recolouring-card.png";
import FeatureCard from "@/components/common/cards/FeatureCard";
import InfoIcon from "@/components/common/InfoIcon";
import ReanoLogo from "@/components/common/ReanoLogo";
import RoomTypeGrid from "@/components/home/RoomTypeGrid";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useSpotlightTarget } from "@/hooks/useSpotlightTarget";
import { useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Index() {
    const name = useAuthStore((state) => state.user?.name);
    const router = useRouter();
    const hasSeenHomeTip = useOnboardingStore((s) => s.hasSeenHomeTip);
    const markHomeTipSeen = useOnboardingStore((s) => s.markHomeTipSeen);

    const { ref: roomGridRef, trigger: showRoomTooltip } = useSpotlightTarget(
        {
            title: "Begin with Your Room",
            text: "See how furniture looks and fits in your real space using Augmented Reality.",
        },
        { borderRadius: 8 },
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
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingBottom: 16,
                }}
                showsVerticalScrollIndicator={false}
                className="px-3"
            >
                <Text className="text-base">Welcome {name} </Text>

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
                <View ref={roomGridRef} collapsable={false} className="mb-6">
                    <Heading className="mb-3 text-lg font-bold">
                        Start by selecting your room
                    </Heading>
                    <RoomTypeGrid />
                </View>

                <VStack space="sm" className="mb-4">
                    <Heading className="mb-1 text-lg font-bold">
                        Recolour your space
                    </Heading>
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
