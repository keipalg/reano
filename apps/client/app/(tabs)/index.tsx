import { useRouter } from "expo-router";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { VStack } from "@/components/ui/vstack";
import { useAuthStore } from "@/store/authStore";
import FeatureCard from "@/components/common/cards/FeatureCard";
import RoomTypeGrid from "@/components/home/RoomTypeGrid";
import ReanoLogo from "@/components/common/ReanoLogo";

export default function Index() {
    const name = useAuthStore((state) => state.user?.name);
    const router = useRouter();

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
                    <ReanoLogo width={38} height={40} />
                </View>
                <Text>Hi {name} 👋</Text>
                <Heading size="2xl" className="mb-4">
                    Ready to design your space?
                </Heading>

                <VStack space="sm" className="mb-6">
                    <Heading size="xl">Design by Room</Heading>
                    <RoomTypeGrid />
                </VStack>

                <VStack space="sm" className="mb-4">
                    <Heading size="xl">Recolour your space</Heading>
                    <FeatureCard
                        heading="Try new colors"
                        subtext="Change colors in your space instantly"
                        onPress={() => router.push("/recolouring")}
                    />
                </VStack>

                <VStack space="sm">
                    <Heading size="xl">Browse Furniture</Heading>
                    <FeatureCard
                        heading="Temp menu for test furniture list"
                        subtext=""
                        onPress={() => router.push("/ar")}
                    />
                </VStack>
            </ScrollView>
        </SafeAreaView>
    );
}
