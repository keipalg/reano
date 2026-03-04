import { useState } from "react";
import { Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { useMutation } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import createClient from "@/utils/honoClient";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { FormControl } from "@/components/ui/form-control";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Heading } from "@/components/ui/heading";
import { MailIcon, UnlockIcon } from "@/components/ui/icon";

export default function Login() {
    const setAuth = useAuthStore((state) => state.setAuth);
    const router = useRouter();
    const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

    const [userId, setUserId] = useState("");
    const [password, setPassword] = useState("");

    const login = async () => {
        const client = createClient("");
        const res = await client.api.auth.login.$post({
            json: {
                userId,
                password,
            },
        });
        if (!res.ok) {
            throw new Error("Login failed");
        }
        const body = await res.json();
        return body as {
            token: string;
            refreshToken: string;
            user: {
                id: string;
                userId: string;
                name: string;
                email: string;
                priceRangePreference: string;
            };
        };
    };

    const {
        mutate: handleLogin,
        isPending,
        error,
    } = useMutation({
        mutationKey: ["auth", "login"],
        mutationFn: login,
        onSuccess: async (data) => {
            await setAuth(data.token, data.refreshToken, data.user);
        },
    });

    return (
        <SafeAreaView>
            <FormControl className="p-4 w-full">
                <VStack className="gap-4">
                    <Heading
                        size="xl"
                        className="text-typography-900 text-center"
                    >
                        Welcome back to Reano
                    </Heading>
                    <VStack space="xs">
                        <Text className="text-typography-500">Email</Text>
                        <Input variant="outline" size="md">
                            <InputSlot className="pl-2">
                                <InputIcon as={MailIcon} />
                            </InputSlot>
                            <InputField
                                placeholder="Email"
                                autoCapitalize="none"
                                onChangeText={setUserId}
                            />
                        </Input>
                    </VStack>
                    <VStack space="xs">
                        <Text className="text-typography-500">Password</Text>
                        <Input variant="outline" size="md">
                            <InputSlot className="pl-2">
                                <InputIcon as={UnlockIcon} />
                            </InputSlot>
                            <InputField
                                placeholder="Password"
                                autoCapitalize="none"
                                secureTextEntry={true}
                                onChangeText={setPassword}
                            />
                        </Input>
                    </VStack>
                    <Button
                        variant="solid"
                        size="md"
                        action="primary"
                        disabled={isPending}
                        onPress={() => handleLogin()}
                    >
                        <ButtonText>
                            {isPending ? "Loading..." : "Login"}
                        </ButtonText>
                    </Button>
                    {error && (
                        <Text style={{ color: "red" }}>{error.message}</Text>
                    )}
                    <HStack className="justify-center gap-1">
                        <Text className="text-typography-500 text-sm">
                            Don't have an account?
                        </Text>
                        <Pressable onPress={() => router.push("/auth/signup")}>
                            <Text className="text-tertiary-600 text-sm">
                                Sign Up
                            </Text>
                        </Pressable>
                    </HStack>
                    {/* DEV ONLY: reset onboarding to test first-user flow */}
                    <Pressable
                        onPress={resetOnboarding}
                        className="items-center mt-4"
                    >
                        <Text className="text-typography-400 text-xs">
                            [Dev] Reset onboarding
                        </Text>
                    </Pressable>
                </VStack>
            </FormControl>
        </SafeAreaView>
    );
}
