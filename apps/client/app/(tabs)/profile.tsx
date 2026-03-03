import { Text } from "@/components/ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { clearAllCache as clearModelCache } from "@/utils/modelCache";
import { clearAllCache as clearThumbnailCache } from "@/utils/thumbnailCache";
import { Alert } from "react-native";

export default function Profile() {
    const logout = useAuthStore((state) => state.logout);
    const name = useAuthStore((state) => state.user?.name);
    const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

    const handleClearModelCache = async () => {
        const result = await clearModelCache();
        Alert.alert(
            "Model Cache Cleared",
            `Deleted: ${result.deleted}\nErrors: ${result.errors.length > 0 ? result.errors.join(", ") : "None"}`,
        );
    };

    const handleClearThumbnailCache = async () => {
        const result = await clearThumbnailCache();
        Alert.alert(
            "Thumbnail Cache Cleared",
            `Deleted: ${result.deleted}\nErrors: ${result.errors.length > 0 ? result.errors.join(", ") : "None"}`,
        );
    };

    return (
        <SafeAreaView>
            <Heading>Profile</Heading>
            <Text>Name: {name}</Text>
            <Button
                variant="solid"
                size="md"
                action="primary"
                onPress={() => logout()}
            >
                <ButtonText>Logout</ButtonText>
            </Button>
            <Button
                variant="outline"
                size="md"
                action="secondary"
                onPress={handleClearModelCache}
                className="mt-4"
            >
                <ButtonText>Clear Model Cache</ButtonText>
            </Button>
            <Button
                variant="outline"
                size="md"
                action="secondary"
                onPress={handleClearThumbnailCache}
                className="mt-4"
            >
                <ButtonText>Clear Thumbnail Cache</ButtonText>
            </Button>
            {__DEV__ && (
                <Button
                    variant="outline"
                    size="md"
                    action="secondary"
                    onPress={resetOnboarding}
                    className="mt-4"
                >
                    <ButtonText>Reset Onboarding</ButtonText>
                </Button>
            )}
        </SafeAreaView>
    );
}
