import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "../store/authStore";
import { useEffect } from "react";
import { Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import "@/global.css";

const queryClient = new QueryClient();

export default function RootLayout() {
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const isLoading = useAuthStore((state) => state.isLoading);
    const loadAuth = useAuthStore((state) => state.loadAuth);

    useEffect(() => {
        loadAuth();
    }, [loadAuth]);

    if (isLoading) {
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
                                name="recolouring/index"
                                options={{ title: "Recolour Your Space" }}
                            />
                            <Stack.Screen
                                name="recolouring/select-surface"
                                options={{ title: "Select Surface" }}
                            />
                            <Stack.Screen
                                name="tempFurnitureList"
                                options={{ title: "Furniture List" }}
                            />
                        </Stack.Protected>
                    </Stack>
                </QueryClientProvider>
            </GluestackUIProvider>
        </GestureHandlerRootView>
    );
}
