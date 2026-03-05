import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { useMutation } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import createClient from "@/utils/honoClient";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField, InputSlot } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { FormControl } from "@/components/ui/form-control";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Heading } from "@/components/ui/heading";
import { AlertCircleIcon, Icon } from "@/components/ui/icon";
import ReanoLogoFull from "@/components/common/ReanoLogoFull";
import {
    UserSvgIcon,
    MailSvgIcon,
    LockSvgIcon,
    EyeOpenSvgIcon,
    EyeCloseSvgIcon,
} from "@/components/common/icons/AuthIcons";

export default function SignUp() {
    const setAuth = useAuthStore((state) => state.setAuth);
    const resetHomeTip = useOnboardingStore((s) => s.resetHomeTip);
    const router = useRouter();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [verifyPassword, setVerifyPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showVerify, setShowVerify] = useState(false);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

    const signUp = async () => {
        if (!name.trim() || !email.trim() || !password || !verifyPassword) {
            setPasswordError("All fields are required");
            throw new Error("All fields are required");
        }
        if (password.length < 8) {
            setPasswordError("Password must be at least 8 characters");
            throw new Error("Password must be at least 8 characters");
        }
        if (password !== verifyPassword) {
            setPasswordError("Passwords do not match");
            throw new Error("Passwords do not match");
        }
        setPasswordError(null);

        const client = createClient("");

        const signupRes = await client.api.auth.signup.$post({
            json: { userId: email, name, email, password },
        });
        if (!signupRes.ok) throw new Error("Sign up failed");

        const loginRes = await client.api.auth.login.$post({
            json: { userId: email, password },
        });
        if (!loginRes.ok) throw new Error("Login after sign up failed");

        const body = await loginRes.json();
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
        mutate: handleSignUp,
        isPending,
        error,
    } = useMutation({
        mutationKey: ["auth", "signup"],
        mutationFn: signUp,
        onSuccess: async (data) => {
            resetHomeTip();
            await setAuth(data.token, data.refreshToken, data.user);
        },
    });

    const isNameInvalid = submitted && !name.trim();
    const isEmailInvalid = submitted && !email.trim();
    const isPasswordInvalid =
        submitted && (!password || passwordError !== null);
    const isVerifyInvalid =
        submitted && (!verifyPassword || passwordError !== null);

    return (
        <SafeAreaView className="flex-1 bg-background-light">
            <ScrollView
                contentContainerStyle={{ flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
            >
                <VStack className="flex-1 px-6 pt-8 pb-8 gap-8">
                    {/* Logo */}
                    <ReanoLogoFull />

                    {/* Header */}
                    <VStack className="gap-1">
                        <Heading size="2xl" className="text-typography-900">
                            Get started
                        </Heading>
                        <Text className="text-typography-500 text-sm">
                            Create an account to start{"\n"}designing your
                            space.
                        </Text>
                    </VStack>

                    {/* Form */}
                    <FormControl className="w-full">
                        <VStack className="gap-4">
                            {/* Name */}
                            <Input
                                variant="outline"
                                size="xl"
                                className="rounded-xl h-14"
                                isInvalid={isNameInvalid}
                            >
                                <InputSlot className="pl-3">
                                    <UserSvgIcon />
                                </InputSlot>
                                <InputField
                                    placeholder="Name"
                                    autoCapitalize="words"
                                    onChangeText={setName}
                                />
                            </Input>

                            {/* Email */}
                            <Input
                                variant="outline"
                                size="xl"
                                className="rounded-xl h-14"
                                isInvalid={isEmailInvalid}
                            >
                                <InputSlot className="pl-3">
                                    <MailSvgIcon />
                                </InputSlot>
                                <InputField
                                    placeholder="Email"
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                    onChangeText={setEmail}
                                />
                            </Input>

                            {/* Password */}
                            <Input
                                variant="outline"
                                size="xl"
                                className="rounded-xl h-14"
                                isInvalid={isPasswordInvalid}
                            >
                                <InputSlot className="pl-3">
                                    <LockSvgIcon />
                                </InputSlot>
                                <InputField
                                    placeholder="Password"
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    onChangeText={setPassword}
                                />
                                <InputSlot
                                    className="pr-3"
                                    onPress={() => setShowPassword((v) => !v)}
                                >
                                    {showPassword ? (
                                        <EyeOpenSvgIcon />
                                    ) : (
                                        <EyeCloseSvgIcon />
                                    )}
                                </InputSlot>
                            </Input>

                            {/* Verify Password */}
                            <Input
                                variant="outline"
                                size="xl"
                                className="rounded-xl h-14"
                                isInvalid={isVerifyInvalid}
                            >
                                <InputSlot className="pl-3">
                                    <LockSvgIcon />
                                </InputSlot>
                                <InputField
                                    placeholder="Verify Password"
                                    secureTextEntry={!showVerify}
                                    autoCapitalize="none"
                                    onChangeText={setVerifyPassword}
                                />
                                <InputSlot
                                    className="pr-3"
                                    onPress={() => setShowVerify((v) => !v)}
                                >
                                    {showVerify ? (
                                        <EyeOpenSvgIcon />
                                    ) : (
                                        <EyeCloseSvgIcon />
                                    )}
                                </InputSlot>
                            </Input>

                            {/* Validation error */}
                            {passwordError && (
                                <HStack className="gap-2 items-center">
                                    <Icon
                                        as={AlertCircleIcon}
                                        size="sm"
                                        className="text-error-600"
                                    />
                                    <Text className="text-error-600 text-sm flex-1">
                                        {passwordError}
                                    </Text>
                                </HStack>
                            )}

                            {/* API error */}
                            {error && !passwordError && (
                                <Text className="text-error-600 text-sm">
                                    {error.message}
                                </Text>
                            )}

                            {/* Sign Up button */}
                            <Button
                                variant="solid"
                                size="lg"
                                action="primary"
                                disabled={isPending}
                                onPress={() => {
                                    setSubmitted(true);
                                    handleSignUp();
                                }}
                                className="bg-black rounded-xl"
                            >
                                <ButtonText
                                    className="text-white text-sm font-semibold"
                                    style={{
                                        fontFamily: "RethinkSans_600SemiBold",
                                    }}
                                >
                                    {isPending ? "Signing up..." : "Sign Up"}
                                </ButtonText>
                            </Button>

                            {/* Log In link */}
                            <HStack className="justify-center gap-1">
                                <Text className="text-typography-500 text-sm">
                                    Already have an account?
                                </Text>
                                <Pressable
                                    onPress={() => router.push("/auth/login")}
                                >
                                    <Text className="text-tertiary-600 text-sm">
                                        Log In
                                    </Text>
                                </Pressable>
                            </HStack>
                        </VStack>
                    </FormControl>

                    {/* OR divider */}
                    <HStack className="items-center gap-3">
                        <View
                            className="flex-1 bg-outline-200"
                            style={{ height: 1 }}
                        />
                        <Text className="text-typography-400 text-xs">OR</Text>
                        <View
                            className="flex-1 bg-outline-200"
                            style={{ height: 1 }}
                        />
                    </HStack>

                    {/* Third-party login placeholders */}
                    <HStack className="gap-3">
                        {(["Google", "Facebook", "Apple"] as const).map(
                            (provider) => (
                                <Pressable
                                    key={provider}
                                    className="flex-1 border border-outline-200 rounded-xl items-center justify-center"
                                    style={{ height: 56 }}
                                >
                                    <View className="w-6 h-6 rounded-full bg-outline-200" />
                                </Pressable>
                            ),
                        )}
                    </HStack>
                </VStack>
            </ScrollView>
        </SafeAreaView>
    );
}
