import { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import { Animated, Text, TouchableOpacity, View } from "react-native";
import { useEffect, useRef, useState } from "react";

const StyleBoardTopTab = ({ state, navigation }: MaterialTopTabBarProps) => {

    const translateX = useRef(new Animated.Value(0)).current;
    const [tabContainerDimention, setTabContainerDimention] = useState({ width: 0, height: 0 });
    const tabWidth = tabContainerDimention.width / state.routes.length;
    const tabHeight = tabContainerDimention.height;

    useEffect(() => {
        if (tabWidth === 0) return;

        Animated.spring(translateX, {
            toValue: state.index * tabWidth,
            useNativeDriver: true,
        }).start();
    }, [state.index, tabWidth]);

    return (
        <View className="bg-gray-300 rounded-full p-2">
            <View className="relative flex flex-row gap-5"
                onLayout={(e) => {
                    setTabContainerDimention(e.nativeEvent.layout);
                }}>
                <Animated.View
                    style={{
                        position: "absolute",
                        width: tabWidth,
                        height: tabHeight,
                        backgroundColor: "white",
                        borderRadius: 999,
                        transform: [{ translateX }],
                    }}
                />
                {
                    state.routes.map((route, index) => {
                        const isFocused = state.index === index;
                        return (
                            <TouchableOpacity
                                key={route.key}
                                onPress={() => navigation.navigate(route.name)}
                                className={`flex-1 rounded-full px-3 py-2 ${isFocused ? "text-primary-500" : "text-gray-500"}`}
                            >
                                <Text className={`text-center text-lg font-medium ${isFocused ? "text-primary-500" : "text-gray-500"}`}>
                                    {route.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })
                }
            </View>
        </View>
    );
}

export default StyleBoardTopTab;