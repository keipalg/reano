import { Text } from "@/components/ui/text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../store/authStore";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";

export default function Profile() {
    const logout = useAuthStore((state) => state.logout);
    const name = useAuthStore((state) => state.user?.name);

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
        </SafeAreaView>
    );
}
