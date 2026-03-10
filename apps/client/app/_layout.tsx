import {
    RethinkSans_400Regular,
    RethinkSans_500Medium,
    RethinkSans_600SemiBold,
    RethinkSans_700Bold,
    useFonts,
} from "@expo-google-fonts/rethink-sans";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { SpotlightOverlay } from "@/components/common/spotlight";
import { Toast } from "@/components/common/Toast";
import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import "@/global.css";
import { useAuthStore } from "../store/authStore";
import { useOnboardingStore } from "../store/onboardingStore";

const queryClient = new QueryClient();

export default function RootLayout() {
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const isLoading = useAuthStore((state) => state.isLoading);
    const loadAuth = useAuthStore((state) => state.loadAuth);
    const hasSeenOnboarding = useOnboardingStore((s) => s.hasSeenOnboarding);
    const onboardingHydrated = useOnboardingStore((s) => s._hydrated);
    const [fontsLoaded] = useFonts({
        RethinkSans_400Regular,
        RethinkSans_500Medium,
        RethinkSans_600SemiBold,
        RethinkSans_700Bold,
    });

    useEffect(() => {
        loadAuth();
    }, [loadAuth]);

    if (isLoading || !fontsLoaded || !onboardingHydrated) {
        return (
            <GestureHandlerRootView style={{ flex: 1 }}>
                <GluestackUIProvider mode="light">
                    <Text
                        style={{
                            flex: 1,
                            textAlign: "center",
                            textAlignVertical: "center",
                        }}
                    >
                        Loading...
                    </Text>
                </GluestackUIProvider>
            </GestureHandlerRootView>
        );
    }

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <GluestackUIProvider mode="light">
                <QueryClientProvider client={queryClient}>
                    <Stack>
                        <Stack.Protected guard={!hasSeenOnboarding}>
                            <Stack.Screen
                                name="onboarding/index"
                                options={{ headerShown: false }}
                            />
                        </Stack.Protected>
                        <Stack.Protected
                            guard={hasSeenOnboarding && !isLoggedIn}
                        >
                            <Stack.Screen
                                name="auth/login"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="auth/signup"
                                options={{ headerShown: false }}
                            />
                        </Stack.Protected>
                        <Stack.Protected
                            guard={hasSeenOnboarding && isLoggedIn}
                        >
                            <Stack.Screen
                                name="(tabs)"
                                options={{
                                    headerShown: false,
                                    contentStyle: {
                                        backgroundColor: "transparent",
                                    },
                                }}
                            />
                            <Stack.Screen
                                name="ar/index"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="ar/furniture-detail"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="recolouring/preview"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="recolouring/select-surface"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="recolouring/apply-color"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="gallery/recolour/index"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="gallery/recolour/[id]"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="gallery/scene/[id]/preview/index"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="furniture/filter"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="furniture/[id]"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="wishlist/[skuId]"
                                options={{ headerShown: false }}
                            />
                        </Stack.Protected>
                    </Stack>
                </QueryClientProvider>
                <SpotlightOverlay />
                <Toast />
            </GluestackUIProvider>
        </GestureHandlerRootView>
    );
}
