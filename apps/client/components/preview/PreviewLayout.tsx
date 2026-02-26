import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "@/components/ui/image";
import { useRef } from "react";
import { PanResponder, Animated } from "react-native";

export type PreviewAction = {
    icon: keyof typeof Ionicons.glyphMap;
    onPress: () => void;
    disabled?: boolean;
};

export type PreviewLayoutProps = {
    title: string;
    imageUrl?: string;
    leftAction?: PreviewAction;
    centerActions?: [PreviewAction, PreviewAction];
    rightAction?: PreviewAction;
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
};

const SWIPE_THRESHOLD = 50;

const PreviewLayout = ({
    title,
    imageUrl,
    leftAction,
    centerActions,
    rightAction,
    onSwipeLeft,
    onSwipeRight,
}: PreviewLayoutProps) => {
    const pan = useRef(new Animated.Value(0)).current;

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return Math.abs(gestureState.dx) > 10;
            },
            onPanResponderMove: (_, gestureState) => {
                pan.setValue(gestureState.dx);
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dx > SWIPE_THRESHOLD && onSwipeRight) {
                    Animated.timing(pan, {
                        toValue: 0,
                        duration: 200,
                        useNativeDriver: true,
                    }).start(() => onSwipeRight());
                } else if (gestureState.dx < -SWIPE_THRESHOLD && onSwipeLeft) {
                    Animated.timing(pan, {
                        toValue: 0,
                        duration: 200,
                        useNativeDriver: true,
                    }).start(() => onSwipeLeft());
                } else {
                    Animated.spring(pan, {
                        toValue: 0,
                        useNativeDriver: true,
                    }).start();
                }
            },
        }),
    ).current;

    return (
        <Box className="flex-1 bg-white">
            <Animated.View
                style={{
                    flex: 1,
                    transform: [{ translateX: pan }],
                }}
                {...panResponder.panHandlers}
            >
                <Box className="flex-1 justify-center items-center bg-black">
                    {imageUrl ? (
                        <Image
                            source={{ uri: imageUrl }}
                            alt={title}
                            className="w-full h-full object-contain"
                        />
                    ) : (
                        <Box className="items-center">
                            <Ionicons name="image-outline" size={64} color="#6b7280" />
                            <Box className="mt-2">
                                <Ionicons name="film-outline" size={32} color="#6b7280" />
                            </Box>
                        </Box>
                    )}
                </Box>
            </Animated.View>

            <Box className="p-4 border-t border-gray-200">
                <HStack className="items-center justify-between">
                    <HStack className="w-12 justify-start">
                        {leftAction && (
                            <Pressable
                                onPress={leftAction.onPress}
                                disabled={leftAction.disabled}
                            >
                                <Ionicons
                                    name={leftAction.icon}
                                    size={28}
                                    color={leftAction.disabled ? "#d1d5db" : "#ef4444"}
                                />
                            </Pressable>
                        )}
                    </HStack>

                    <HStack className="gap-8">
                        {centerActions?.[0] && (
                            <Pressable
                                onPress={centerActions[0].onPress}
                                disabled={centerActions[0].disabled}
                            >
                                <Ionicons
                                    name={centerActions[0].icon}
                                    size={28}
                                    color={
                                        centerActions[0].disabled
                                            ? "#d1d5db"
                                            : "#000"
                                    }
                                />
                            </Pressable>
                        )}
                        {centerActions?.[1] && (
                            <Pressable
                                onPress={centerActions[1].onPress}
                                disabled={centerActions[1].disabled}
                            >
                                <Ionicons
                                    name={centerActions[1].icon}
                                    size={28}
                                    color={
                                        centerActions[1].disabled
                                            ? "#d1d5db"
                                            : "#000"
                                    }
                                />
                            </Pressable>
                        )}
                    </HStack>

                    <HStack className="w-12 justify-end">
                        {rightAction && (
                            <Pressable
                                onPress={rightAction.onPress}
                                disabled={rightAction.disabled}
                            >
                                <Ionicons
                                    name={rightAction.icon}
                                    size={28}
                                    color={rightAction.disabled ? "#d1d5db" : "#000"}
                                />
                            </Pressable>
                        )}
                    </HStack>
                </HStack>
            </Box>
        </Box>
    );
};

export default PreviewLayout;
