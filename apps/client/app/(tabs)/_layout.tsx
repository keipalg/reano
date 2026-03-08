import { Tabs } from "expo-router";
import { Image, Text } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

const whishlistSolidPng = require("@/assets/icons/whishlist-solid.png");

const ICON_SIZE = 24;

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: "#CC5D28",
                tabBarInactiveTintColor: "#262626",
                tabBarLabel: ({ focused, color, children }) => (
                    <Text
                        style={{
                            fontFamily: focused
                                ? "RethinkSans_700Bold"
                                : "RethinkSans_600SemiBold",
                            fontSize: 11,
                            letterSpacing: 0.2,
                            color,
                        }}
                    >
                        {children}
                    </Text>
                ),
                tabBarStyle: {
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                    overflow: "hidden",
                    backgroundColor: "#F6F8FA",
                    paddingTop: 12,
                    paddingHorizontal: 32,
                    height: 90,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "Home",
                    tabBarIcon: ({ focused }) => (
                        <ReanoIcon
                            name={focused ? "home-solid" : "home-lined"}
                            size={ICON_SIZE}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="style"
                options={{
                    title: "Styles",
                    tabBarIcon: ({ focused }) => (
                        <ReanoIcon
                            name={focused ? "styles-solid" : "styles-lined"}
                            size={ICON_SIZE}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="gallery"
                options={{
                    title: "Gallery",
                    tabBarIcon: ({ focused }) => (
                        <ReanoIcon
                            name={focused ? "gallery-solid" : "gallery-lined"}
                            size={ICON_SIZE}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="wishlist"
                options={{
                    title: "Wish List",
                    tabBarIcon: ({ focused }) =>
                        focused ? (
                            <Image
                                source={whishlistSolidPng}
                                style={{ width: ICON_SIZE, height: ICON_SIZE }}
                            />
                        ) : (
                            <ReanoIcon name="whishlist-lined" size={ICON_SIZE} />
                        ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ focused }) => (
                        <ReanoIcon
                            name={focused ? "profile-solid" : "user"}
                            size={ICON_SIZE}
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
