import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import InfoIcon from "@/components/common/InfoIcon";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import FeatureCard from "@/components/common/cards/FeatureCard";
import RoomTypeGrid from "@/components/home/RoomTypeGrid";
import ReanoLogo from "@/components/common/ReanoLogo";
import { useSpotlightTarget } from "@/hooks/useSpotlightTarget";


export default function Index() {
    const name = useAuthStore((state) => state.user?.name);
    const router = useRouter();
    const hasSeenHomeTip = useOnboardingStore((s) => s.hasSeenHomeTip);
    const markHomeTipSeen = useOnboardingStore((s) => s.markHomeTipSeen);

    const { ref: roomGridRef, trigger: showRoomTooltip } = useSpotlightTarget(
        {
            title: "Begin with Your Room",
            text: "See how furniture looks and fits in your real space using Argumented Reality.",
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
        <SafeAreaView className="flex-1">
            <ScrollView
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    paddingBottom: 32,
                }}
                showsVerticalScrollIndicator={false}
            >
                <View style={{ alignSelf: "flex-start", marginBottom: 4 }}>
                    <ReanoLogo width={24} height={28} />
                </View>
                <Text>Welcome {name} </Text>

                {/* Heading row with info button to re-trigger the tooltip */}
                <HStack space="xs" className="items-center mb-4">
                    <Heading size="2xl">Create your style in AR</Heading>
                    <Pressable onPress={showRoomTooltip} hitSlop={8}>
                        <InfoIcon />
                    </Pressable>
                </HStack>

                {/* Room grid — spotlight target */}
                <View ref={roomGridRef} collapsable={false} className="mb-6">
                    <Heading size="xl" className="mb-3">
                        Start by selecting room
                    </Heading>
                    <RoomTypeGrid />
                </View>

                <VStack space="sm" className="mb-4">
                    <Heading size="xl">Recolour your space</Heading>
                    <FeatureCard
                        heading="Try new colors"
                        subtext="Change colors in your space instantly"
                        onPress={() => router.push("/recolouring")}
                    />
                </VStack>
            </ScrollView>
        </SafeAreaView>
    );
}