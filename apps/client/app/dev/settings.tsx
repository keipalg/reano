import { useOnboardingStore } from "@/store/onboardingStore";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ToggleRowProps = {
    label: string;
    isEnabled: boolean;
    onToggle: () => void;
    onReset: () => void;
};

function ToggleRow({ label, isEnabled, onReset }: ToggleRowProps) {
    return (
        <View className="py-4 border-b border-gray-200">
            <HStack className="justify-between items-center">
                <Text>{label}</Text>
                <View className="flex-row gap-2">
                    <Text
                        className={
                            isEnabled ? "text-green-600" : "text-gray-400"
                        }
                    >
                        {isEnabled ? "✓ Seen" : "Not seen"}
                    </Text>
                    {isEnabled && (
                        <Button size="xs" variant="outline" onPress={onReset}>
                            <ButtonText>Reset</ButtonText>
                        </Button>
                    )}
                </View>
            </HStack>
        </View>
    );
}

export default function DevSettingsScreen() {
    const {
        hasSeenOnboarding,
        hasSeenHomeTip,
        hasSeenStyleBoardTip,
        hasSeenARGestureGuide,
        completeOnboarding,
        markHomeTipSeen,
        markStyleBoardTipSeen,
        markARGestureGuideSeen,
        resetOnboarding,
        resetHomeTip,
        resetStyleBoardTip,
        resetARGestureGuide,
    } = useOnboardingStore();

    const handleResetAll = () => {
        resetOnboarding();
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <ScrollView className="flex-1 px-4">
                <Heading size="xl" className="mt-4 mb-2">
                    Developer Settings
                </Heading>
                <Text className="text-typography-500 mb-6">
                    Manage onboarding states
                </Text>

                <VStack className="gap-1">
                    <ToggleRow
                        label="Main Onboarding"
                        isEnabled={hasSeenOnboarding}
                        onToggle={completeOnboarding}
                        onReset={resetOnboarding}
                    />
                    <ToggleRow
                        label="Home Tip"
                        isEnabled={hasSeenHomeTip}
                        onToggle={markHomeTipSeen}
                        onReset={resetHomeTip}
                    />
                    <ToggleRow
                        label="StyleBoard Tip"
                        isEnabled={hasSeenStyleBoardTip}
                        onToggle={markStyleBoardTipSeen}
                        onReset={resetStyleBoardTip}
                    />
                    <ToggleRow
                        label="AR Gesture Guide"
                        isEnabled={hasSeenARGestureGuide}
                        onToggle={markARGestureGuideSeen}
                        onReset={resetARGestureGuide}
                    />
                </VStack>

                <View className="mt-8 mb-8">
                    <Button
                        variant="outline"
                        size="md"
                        action="negative"
                        onPress={handleResetAll}
                    >
                        <ButtonText>Reset All Onboarding</ButtonText>
                    </Button>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
