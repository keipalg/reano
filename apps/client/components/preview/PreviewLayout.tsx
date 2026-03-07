import {
    ReanoIcon,
    type ReanoIconName,
} from "@/components/common/icons/ReanoIcon";
import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Image } from "@/components/ui/image";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    PanResponder,
    Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type PreviewAction = {
    icon?: keyof typeof Ionicons.glyphMap;
    reanoIcon?: ReanoIconName;
    onPress: () => void;
    disabled?: boolean;
    circled?: boolean;
    label?: string;
};

export type PreviewLayoutProps = {
    title?: string;
    subtitle?: string;
    imageUrl?: string;
    imageOverlay?: React.ReactNode;
    leftAction?: PreviewAction;
    centerActions?: [PreviewAction, PreviewAction];
    centerActionsEnclosed?: boolean;
    rightAction?: PreviewAction;
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
};

const SWIPE_THRESHOLD = 50;

const ActionButton = ({ action }: { action: PreviewAction }) => {
    const icon = action.reanoIcon ? (
        <ReanoIcon name={action.reanoIcon} />
    ) : action.icon ? (
        <Ionicons
            name={action.icon}
            size={24}
            color={action.disabled ? "#d1d5db" : "#000"}
        />
    ) : null;

    return (
        <Pressable
            onPress={action.onPress}
            disabled={action.disabled}
            style={{ opacity: action.disabled ? 0.3 : 1 }}
        >
            {action.circled ? (
                <Box
                    className="w-14 h-14 rounded-full items-center justify-center"
                    style={{ borderWidth: 1, borderColor: "#000" }}
                >
                    {icon}
                </Box>
            ) : (
                icon
            )}
        </Pressable>
    );
};

const PreviewLayout = ({
    title,
    subtitle,
    imageUrl,
    imageOverlay,
    leftAction,
    centerActions,
    centerActionsEnclosed,
    rightAction,
    onSwipeLeft,
    onSwipeRight,
}: PreviewLayoutProps) => {
    const { top, bottom } = useSafeAreaInsets();
    const [isImageLoading, setIsImageLoading] = useState(false);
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
            {/* Top header */}
            {title && (
                <VStack
                    className="items-center justify-center px-4 border-b border-gray-100"
                    style={{ height: top + 72, paddingTop: top }}
                >
                    <Text className="font-semibold text-base leading-tight">
                        {title}
                    </Text>
                    {subtitle ? (
                        <Text className="text-xs text-gray-400 mt-0.5">
                            {subtitle}
                        </Text>
                    ) : null}
                </VStack>
            )}

            {/* Image area */}
            <Animated.View
                style={{ flex: 1, transform: [{ translateX: pan }] }}
                {...panResponder.panHandlers}
            >
                <Box className="flex-1 justify-center items-center bg-black">
                    {imageUrl ? (
                        <>
                            <Image
                                source={{ uri: imageUrl }}
                                alt={title ?? ""}
                                className="w-full h-full object-contain"
                                onLoadStart={() => setIsImageLoading(true)}
                                onLoad={() => setIsImageLoading(false)}
                            />
                            {isImageLoading && (
                                <ActivityIndicator
                                    size="large"
                                    color="#fff"
                                    style={{ position: "absolute" }}
                                />
                            )}
                            {imageOverlay}
                        </>
                    ) : (
                        <Box className="items-center">
                            <Ionicons
                                name="image-outline"
                                size={64}
                                color="#6b7280"
                            />
                            <Box className="mt-2">
                                <Ionicons
                                    name="film-outline"
                                    size={32}
                                    color="#6b7280"
                                />
                            </Box>
                        </Box>
                    )}
                </Box>
            </Animated.View>

            {/* Bottom controls */}
            <Box
                className="px-4 pt-4 border-t border-gray-200"
                style={{ paddingBottom: bottom + 16 }}
            >
                <HStack className="items-center justify-between">
                    {/* Left slot */}
                    <Box className="w-[60px] items-start">
                        {leftAction && <ActionButton action={leftAction} />}
                    </Box>

                    {/* Center actions */}
                    {centerActions &&
                        (centerActionsEnclosed ? (
                            <HStack
                                className="items-center justify-center h-14 px-6 rounded-xl gap-5"
                                style={{
                                    borderWidth: 1,
                                    borderColor: "#000",
                                }}
                            >
                                <ActionButton action={centerActions[0]} />
                                <ActionButton action={centerActions[1]} />
                            </HStack>
                        ) : (
                            <HStack className="items-center gap-8">
                                <ActionButton action={centerActions[0]} />
                                <ActionButton action={centerActions[1]} />
                            </HStack>
                        ))}

                    {/* Right slot */}
                    <Box className="w-[60px] items-end">
                        {rightAction && <ActionButton action={rightAction} />}
                    </Box>
                </HStack>
            </Box>
        </Box>
    );
};

export default PreviewLayout;
