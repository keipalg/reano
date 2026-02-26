import {
    RethinkSans_600SemiBold,
    useFonts,
} from "@expo-google-fonts/rethink-sans";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import "@/global.css";
import { useAuthStore } from "../store/authStore";

const queryClient = new QueryClient();

export default function RootLayout() {
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const isLoading = useAuthStore((state) => state.isLoading);
    const loadAuth = useAuthStore((state) => state.loadAuth);
    const [fontsLoaded] = useFonts({ RethinkSans_600SemiBold });

    useEffect(() => {
        loadAuth();
    }, [loadAuth]);

    if (isLoading || !fontsLoaded) {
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
                        <Stack.Protected guard={!isLoggedIn}>
                            <Stack.Screen
                                name="auth/login"
                                options={{ headerShown: false }}
                            />
                        </Stack.Protected>
                        <Stack.Protected guard={isLoggedIn}>
                            <Stack.Screen
                                name="(tabs)"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="ar/index"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="gallery/recolour/index"
                                options={{ headerShown: false }}
                            />
                            <Stack.Screen
                                name="recolouring/index"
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
            </GluestackUIProvider>
        </GestureHandlerRootView>
    );
}
