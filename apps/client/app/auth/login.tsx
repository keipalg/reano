import { useState } from "react";
import { Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { useMutation } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import createClient from "@/utils/honoClient";
import { Text } from "@/components/ui/text";
import { FormControl } from "@/components/ui/form-control";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import ReanoLogoFull from "@/components/common/ReanoLogoFull";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import AuthInput from "@/components/common/input/AuthInput";
import {
    MailSvgIcon,
    LockSvgIcon,
    EyeOpenSvgIcon,
    EyeCloseSvgIcon,
} from "@/components/common/icons/AuthIcons";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

export default function Login() {
    const setAuth = useAuthStore((state) => state.setAuth);
    const router = useRouter();
    const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

    const [userId, setUserId] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const login = async () => {
        const client = createClient("");
        const res = await client.api.auth.login.$post({
            json: { userId, password },
        });
        if (!res.ok) throw new Error("Login failed");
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
        <SafeAreaView className="flex-1 bg-white">
            <ScrollView
                contentContainerStyle={{ flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
            >
                <FormControl className="flex-1 px-8 pt-10">
                    <VStack className="gap-8">
                        <ReanoLogoFull width={80.789} height={18.385} />
                        <VStack className="mt-3">
                            <Text className="text-reano-h1 text-reano-neutral-100">
                                Welcome back
                            </Text>
                            <Text className="text-sm text-reano-neutral-70 font-normal">
                                Your designs are waiting for you.
                            </Text>
                        </VStack>
                        <VStack className="gap-3">
                            <AuthInput
                                placeholder="Email"
                                autoCapitalize="none"
                                keyboardType="email-address"
                                onChangeText={setUserId}
                                leftIcon={<MailSvgIcon />}
                            />
                            <VStack className="gap-1">
                                <AuthInput
                                    placeholder="Password"
                                    autoCapitalize="none"
                                    secureTextEntry={!showPassword}
                                    onChangeText={setPassword}
                                    leftIcon={<LockSvgIcon />}
                                    rightSlot={
                                        <Pressable
                                            onPress={() =>
                                                setShowPassword((v) => !v)
                                            }
                                        >
                                            {showPassword ? (
                                                <EyeOpenSvgIcon />
                                            ) : (
                                                <EyeCloseSvgIcon />
                                            )}
                                        </Pressable>
                                    }
                                />
                                {error && (
                                    <HStack className="items-center gap-1 mt-0.5">
                                        <ReanoIcon
                                            name="caution"
                                            size={14}
                                            color="#cc5d28"
                                        />
                                        <Text
                                            className="text-xs"
                                            style={{ color: "#cc5d28" }}
                                        >
                                            Incorrect Email or Password
                                        </Text>
                                    </HStack>
                                )}
                            </VStack>
                        </VStack>
                        <PrimaryButton
                            onPress={() => handleLogin()}
                            disabled={isPending}
                            className="w-full mt-3"
                        >
                            {isPending ? "Loading..." : "Log In"}
                        </PrimaryButton>
                        <HStack className="justify-center gap-1">
                            <Text className="font-normal text-reano-neutral-70 text-sm">
                                Don&apos;t have an account?
                            </Text>
                            <Pressable
                                onPress={() => router.push("/auth/signup")}
                            >
                                <Text className="text-reano-main-100 text-sm font-semibold">
                                    Sign Up
                                </Text>
                            </Pressable>
                        </HStack>
                        {/* DEV ONLY: reset onboarding to test first-user flow */}
                        <Pressable
                            onPress={resetOnboarding}
                            className="items-center"
                        >
                            <Text className="text-typography-400 text-xs">
                                [Dev] Reset onboarding
                            </Text>
                        </Pressable>
                    </VStack>
                </FormControl>
            </ScrollView>
        </SafeAreaView>
    );
}
