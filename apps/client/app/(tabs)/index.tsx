import { Link, useRouter } from "expo-router";
import { Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { VStack } from "@/components/ui/vstack";
import { useAuthStore } from "../../store/authStore";
import FeatureCard from "@/components/cards/FeatureCard";

export default function Index() {
    const name = useAuthStore((state) => state.user?.name);
    const router = useRouter();

    return (
        <SafeAreaView className="flex-1 px-4 pt-4">
            <Text>Hi {name} 👋</Text>
            <Heading size="2xl">Ready to design your space?</Heading>

            <VStack space="sm">
                <Heading size="xl">Recolour your space</Heading>
                <FeatureCard
                    heading="Try new colors"
                    subtext="Change colors in your space instantly"
                    onPress={() => router.push("/recolouring")}
                />
            </VStack>

            {/* TODO: After AR screen is ready, tempFurnitureList.tsx has to be removed */}
            <Link href="/tempFurnitureList" asChild>
                <Pressable>
                    <Text>Browse Furniture</Text>
                </Pressable>
            </Link>
        </SafeAreaView>
    );
}
