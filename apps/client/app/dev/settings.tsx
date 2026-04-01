import { useState, useEffect } from "react";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useARDevStore } from "@/store/arDevStore";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { View, ScrollView, ActivityIndicator, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { clearAllCache, getCacheStats } from "@/utils/modelCache";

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

    const { useARPlaneSelector, toggleARPlaneSelector, occlusionMode, setOcclusionMode } =
        useARDevStore();

    const [cacheCount, setCacheCount] = useState<number | null>(null);
    const [cacheSize, setCacheSize] = useState<number | null>(null);
    const [clearing, setClearing] = useState(false);

    useEffect(() => {
        loadCacheStats();
    }, []);

    const loadCacheStats = async () => {
        const stats = await getCacheStats();
        setCacheCount(stats.count);
        setCacheSize(stats.totalSize);
    };

    const handleResetAll = () => {
        resetOnboarding();
    };

    const handleClearCache = async () => {
        setClearing(true);
        try {
            await clearAllCache();
            await loadCacheStats();
        } finally {
            setClearing(false);
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return "0 B";
        const k = 1024;
        const sizes = ["B", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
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

                <Heading size="lg" className="mt-4 mb-2">
                    AR Settings
                </Heading>
                <Text className="text-typography-500 mb-4">
                    AR plane component mode
                </Text>

                <View className="py-4 border border-gray-200 rounded-lg px-4 mb-4">
                    <HStack className="justify-between items-center">
                        <VStack>
                            <Text className="font-medium">
                                Use ViroARPlaneSelector
                            </Text>
                            <Text className="text-typography-500 text-sm">
                                {useARPlaneSelector
                                    ? "Tap-to-select plane mode (v2.53.0)"
                                    : "Legacy auto-detect plane mode"}
                            </Text>
                        </VStack>
                        <Switch
                            value={useARPlaneSelector}
                            onValueChange={toggleARPlaneSelector}
                        />
                    </HStack>
                </View>

                <Text className="text-typography-500 mb-2">
                    Occlusion mode
                </Text>

                <HStack className="border border-gray-200 rounded-lg overflow-hidden mb-4">
                    <View className="flex-1">
                        <Button
                            variant={occlusionMode === "depthBased" ? "solid" : "outline"}
                            size="sm"
                            onPress={() => setOcclusionMode("depthBased")}
                        >
                            <ButtonText>Depth Based</ButtonText>
                        </Button>
                    </View>
                    <View className="flex-1">
                        <Button
                            variant={occlusionMode === "peopleOnly" ? "solid" : "outline"}
                            size="sm"
                            onPress={() => setOcclusionMode("peopleOnly")}
                        >
                            <ButtonText>People Only</ButtonText>
                        </Button>
                    </View>
                </HStack>
                <Text className="text-typography-400 text-xs mb-4">
                    {occlusionMode === "depthBased"
                        ? "Virtual objects hidden by any physical object (walls, furniture, etc.)"
                        : "Virtual objects hidden only when a person passes in front"}
                </Text>

                <Heading size="lg" className="mt-4 mb-2">
                    Cache Management
                </Heading>
                <Text className="text-typography-500 mb-4">
                    3D model cache
                </Text>

                <View className="py-4 border border-gray-200 rounded-lg px-4 mb-4">
                    <HStack className="justify-between items-center">
                        <VStack>
                            <Text className="font-medium">
                                {cacheCount ?? "..."} models cached
                            </Text>
                            <Text className="text-typography-500 text-sm">
                                {cacheSize != null ? formatBytes(cacheSize) : "..."}
                            </Text>
                        </VStack>
                        <Button
                            size="sm"
                            variant="outline"
                            action="negative"
                            onPress={handleClearCache}
                            disabled={clearing || (cacheCount ?? 0) === 0}
                        >
                            {clearing ? (
                                <ActivityIndicator size="small" />
                            ) : (
                                <ButtonText>Clear Cache</ButtonText>
                            )}
                        </Button>
                    </HStack>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
