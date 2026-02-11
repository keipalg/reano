import { Text } from "@/components/ui/text";
import { useAuthStore } from "../../store/authStore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";

export default function Index() {
    const name = useAuthStore((state) => state.user?.name);

    return (
        <SafeAreaView>
            <Text>Hi {name} 👋</Text>
            <Heading>Ready to design your space?</Heading>
        </SafeAreaView>
    );
}
