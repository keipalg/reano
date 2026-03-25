import { useState } from "react";
import { Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { useMutation } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import createClient from "@/utils/honoClient";
import { preloadModels } from "@/utils/preloadModels";
import { Text } from "@/components/ui/text";
import { FormControl } from "@/components/ui/form-control";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import ReanoLogoFull from "@/components/common/ReanoLogoFull";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import AuthInput from "@/components/common/input/AuthInput";
import {
    UserSvgIcon,
    MailSvgIcon,
    LockSvgIcon,
    EyeOpenSvgIcon,
    EyeCloseSvgIcon,
} from "@/components/common/icons/AuthIcons";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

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

    const fillDemo = () => {
        setName("Kanta");
        setEmail(`kankan+${Math.random().toString(36).slice(2, 8)}@reano.com`);
        setPassword("demo1234");
        setVerifyPassword("demo1234");
        setPasswordError(null);
        setSubmitted(false);
    };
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
            preloadModels(data.token).catch((err) => {
                console.error("[Signup] Failed to preload models:", err);
            });
        },
    });

    const isNameInvalid = submitted && !name.trim();
    const isEmailInvalid = submitted && !email.trim();
    const isPasswordInvalid =
        submitted && (!password || passwordError !== null);
    const isVerifyInvalid =
        submitted && (!verifyPassword || passwordError !== null);

    const errorMessage =
        passwordError ?? (error && !passwordError ? error.message : null);

    return (
        <SafeAreaView className="flex-1 bg-white">
            <ScrollView
                contentContainerStyle={{ flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
            >
                <FormControl className="flex-1 px-8 pt-9 pb-8">
                    <VStack className="gap-8">
                        <Pressable onPress={fillDemo}>
                            <ReanoLogoFull width={80.789} height={18.385} />
                        </Pressable>
                        <VStack className="mt-3">
                            <Text className="text-reano-h1 text-reano-neutral-100">
                                Get started
                            </Text>
                            <Text className="text-sm text-reano-neutral-70 font-normal">
                                Create an account to start{"\n"}designing your
                                space.
                            </Text>
                        </VStack>
                        <VStack className="gap-3">
                            <AuthInput
                                placeholder="Name"
                                autoCapitalize="words"
                                value={name}
                                onChangeText={setName}
                                isInvalid={isNameInvalid}
                                leftIcon={<UserSvgIcon />}
                            />
                            <AuthInput
                                placeholder="Email"
                                autoCapitalize="none"
                                keyboardType="email-address"
                                value={email}
                                onChangeText={setEmail}
                                isInvalid={isEmailInvalid}
                                leftIcon={<MailSvgIcon />}
                            />
                            <AuthInput
                                placeholder="Password"
                                autoCapitalize="none"
                                secureTextEntry={!showPassword}
                                value={password}
                                onChangeText={setPassword}
                                isInvalid={isPasswordInvalid}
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
                            <AuthInput
                                placeholder="Verify Password"
                                autoCapitalize="none"
                                secureTextEntry={!showVerify}
                                value={verifyPassword}
                                onChangeText={setVerifyPassword}
                                isInvalid={isVerifyInvalid}
                                leftIcon={<LockSvgIcon />}
                                rightSlot={
                                    <Pressable
                                        onPress={() => setShowVerify((v) => !v)}
                                    >
                                        {showVerify ? (
                                            <EyeOpenSvgIcon />
                                        ) : (
                                            <EyeCloseSvgIcon />
                                        )}
                                    </Pressable>
                                }
                            />
                            {errorMessage && (
                                <HStack className="items-center gap-1">
                                    <ReanoIcon
                                        name="caution"
                                        size={14}
                                        color="#cc5d28"
                                    />
                                    <Text
                                        className="text-xs flex-1"
                                        style={{ color: "#cc5d28" }}
                                    >
                                        {errorMessage}
                                    </Text>
                                </HStack>
                            )}
                            <PrimaryButton
                                onPress={() => {
                                    setSubmitted(true);
                                    handleSignUp();
                                }}
                                disabled={isPending}
                                className="w-full mt-7"
                            >
                                {isPending ? "Signing up..." : "Sign Up"}
                            </PrimaryButton>
                            <HStack className="justify-center mt-4 gap-1">
                                <Text className="font-normal text-reano-neutral-70 text-sm">
                                    Already have an account?
                                </Text>
                                <Pressable
                                    onPress={() => router.push("/auth/login")}
                                >
                                    <Text className="text-reano-main-100 text-sm font-semibold">
                                        Log In
                                    </Text>
                                </Pressable>
                            </HStack>
                        </VStack>
                    </VStack>
                </FormControl>
            </ScrollView>
        </SafeAreaView>
    );
}
