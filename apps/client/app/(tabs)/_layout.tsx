import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

export default function TabLayout() {
    return (
        <Tabs screenOptions={{ headerShown: false }}>
            <Tabs.Screen
                name="index"
                options={{
                    title: "Home",
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? "home-sharp" : "home-outline"}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="style"
                options={{
                    title: "Styles",
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? "copy" : "copy-outline"}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="gallery"
                options={{
                    title: "Gallery",
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? "images" : "images-outline"}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="wishlist"
                options={{
                    title: "Wish List",
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? "reader" : "reader-outline"}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? "person" : "person-outline"}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="recolouring"
                options={{
                    tabBarButton: () => null,
                    tabBarItemStyle: { flex: 0, width: 0 },
                }}
            />
        </Tabs>
    );
}
