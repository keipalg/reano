import ActionIconButtonClean from "@/components/common/button/ActionIconButtonClean";
import ActionIconButtonOutlined from "@/components/common/button/ActionIconButtonOutlined";
import type { ReanoIconName } from "@/components/common/icons/ReanoIcon";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { reanoColors } from "@/constants/colors";
import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Image } from "@/components/ui/image";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import Ionicons from "@expo/vector-icons/Ionicons";
import { VideoView, useVideoPlayer } from "expo-video";
import React, {
    forwardRef,
    useImperativeHandle,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Animated,
    PanResponder,
    Pressable,
    StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type PreviewAction = {
    icon?: keyof typeof Ionicons.glyphMap;
    reanoIcon?: ReanoIconName;
    reanoIconPressed?: ReanoIconName;
    onPress: () => void;
    disabled?: boolean;
    label?: string;
};

export type PreviewLayoutProps = {
    title?: string;
    subtitle?: string;
    imageUrl?: string;
    videoUrl?: string;
    imageOverlay?: React.ReactNode;
    leftAction?: PreviewAction;
    centerActions?: [PreviewAction, PreviewAction];
    centerActionsEnclosed?: boolean;
    rightAction?: PreviewAction;
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
};

export type PreviewLayoutRef = {
    play: () => void;
};

const SWIPE_THRESHOLD = 50;

const IoniconsFallback = ({ action }: { action: PreviewAction }) => (
    <Pressable
        onPress={action.onPress}
        disabled={action.disabled}
        style={{ opacity: action.disabled ? 0.3 : 1 }}
    >
        <Ionicons name={action.icon!} size={24} color="#000" />
    </Pressable>
);

const PreviewLayout = forwardRef<PreviewLayoutRef, PreviewLayoutProps>(
    (
        {
            title,
            subtitle,
            imageUrl,
            videoUrl,
            imageOverlay,
            leftAction,
            centerActions,
            centerActionsEnclosed,
            rightAction,
            onSwipeLeft,
            onSwipeRight,
        },
        ref,
    ) => {
        const { top, bottom } = useSafeAreaInsets();
        const [isImageLoading, setIsImageLoading] = useState(false);
        const [isVideoLoading, _setIsVideoLoading] = useState(false);
        const [videoError, _setVideoError] = useState(false);
        const [isPlaying, setIsPlaying] = useState(false);
        const [leftActionPressed, setLeftActionPressed] = useState(false);
        const [centerAction0Pressed, setCenterAction0Pressed] = useState(false);
        const [centerAction1Pressed, setCenterAction1Pressed] = useState(false);
        const [rightActionPressed, setRightActionPressed] = useState(false);
        const pan = useRef(new Animated.Value(0)).current;
        const playerRef = useRef<ReturnType<typeof useVideoPlayer> | null>(
            null,
        );

        const player = useVideoPlayer(videoUrl || "", (player) => {
            player.loop = false;
            playerRef.current = player;
        });

        useImperativeHandle(ref, () => ({
            play: () => {
                if (player && !isPlaying) {
                    player.play();
                    setIsPlaying(true);
                }
            },
        }));

        const handlePlayVideo = () => {
            if (player) {
                player.play();
                setIsPlaying(true);
            }
        };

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
                    } else if (
                        gestureState.dx < -SWIPE_THRESHOLD &&
                        onSwipeLeft
                    ) {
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
                        className="items-center justify-center px-20 border-b border-gray-100"
                        style={{ height: top + 72, paddingTop: top }}
                    >
                        <Text
                            className="font-semibold text-base leading-tight text-center"
                            numberOfLines={2}
                        >
                            {title}
                        </Text>
                        {subtitle ? (
                            <Text className="text-xs text-gray-400 mt-0.5">
                                {subtitle}
                            </Text>
                        ) : null}
                    </VStack>
                )}

                {/* Image/Video area */}
                <Animated.View
                    style={{ flex: 1, transform: [{ translateX: pan }] }}
                    {...panResponder.panHandlers}
                >
                    <Box className="flex-1 justify-center items-center bg-black">
                        {videoUrl && !videoError ? (
                            <>
                                <VideoView
                                    player={player}
                                    style={{ width: "100%", height: "100%" }}
                                    contentFit="contain"
                                    nativeControls={true}
                                />
                                {isVideoLoading && (
                                    <ActivityIndicator
                                        size="large"
                                        color="#fff"
                                        style={{ position: "absolute" }}
                                    />
                                )}
                                {!isPlaying && (
                                    <Pressable
                                        style={styles.playOverlay}
                                        onPress={handlePlayVideo}
                                    >
                                        <Box className="w-20 h-20 rounded-full bg-black/60 justify-center items-center">
                                            <ReanoIcon
                                                name="play"
                                                size={48}
                                                color="white"
                                            />
                                        </Box>
                                    </Pressable>
                                )}
                            </>
                        ) : videoUrl && videoError ? (
                            <Box className="items-center">
                                <Ionicons
                                    name="videocam-outline"
                                    size={64}
                                    color="#6b7280"
                                />
                                <Text className="text-gray-400 mt-2">
                                    Video unavailable
                                </Text>
                            </Box>
                        ) : imageUrl ? (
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
                    className="px-8 pt-4 border-t border-gray-200"
                    style={{ paddingBottom: bottom }}
                >
                    <HStack className="items-end justify-between">
                        {/* Left slot */}
                        <Box className="w-[60px] items-start">
                            {leftAction?.reanoIcon && (
                                <VStack
                                    className="items-center"
                                    style={{ gap: 6 }}
                                >
                                    <ActionIconButtonOutlined
                                        name={leftAction.reanoIcon}
                                        namePressed={
                                            leftAction.reanoIconPressed
                                        }
                                        disabled={leftAction.disabled}
                                        onPress={leftAction.onPress}
                                        onPressIn={() =>
                                            setLeftActionPressed(true)
                                        }
                                        onPressOut={() =>
                                            setLeftActionPressed(false)
                                        }
                                    />
                                    {leftAction.label && (
                                        <Text
                                            style={[
                                                styles.label,
                                                leftActionPressed &&
                                                    styles.centerLabelPressed,
                                            ]}
                                        >
                                            {leftAction.label}
                                        </Text>
                                    )}
                                </VStack>
                            )}
                        </Box>

                        {/* Center actions */}
                        {centerActions && (
                            <VStack style={{ gap: 6 }}>
                                {/* Cosmetic border box — wraps icons only */}
                                {centerActionsEnclosed ? (
                                    <HStack className="items-center px-6 py-3 rounded-xl gap-8 border-2 border-reano-neutral-100">
                                        {centerActions[0].reanoIcon && (
                                            <ActionIconButtonClean
                                                name={
                                                    centerActions[0].reanoIcon
                                                }
                                                namePressed={
                                                    centerActions[0]
                                                        .reanoIconPressed
                                                }
                                                disabled={
                                                    centerActions[0].disabled
                                                }
                                                onPress={
                                                    centerActions[0].onPress
                                                }
                                                onPressIn={() =>
                                                    setCenterAction0Pressed(
                                                        true,
                                                    )
                                                }
                                                onPressOut={() =>
                                                    setCenterAction0Pressed(
                                                        false,
                                                    )
                                                }
                                            />
                                        )}
                                        {centerActions[1].reanoIcon && (
                                            <ActionIconButtonClean
                                                name={
                                                    centerActions[1].reanoIcon
                                                }
                                                namePressed={
                                                    centerActions[1]
                                                        .reanoIconPressed
                                                }
                                                disabled={
                                                    centerActions[1].disabled
                                                }
                                                onPress={
                                                    centerActions[1].onPress
                                                }
                                                onPressIn={() =>
                                                    setCenterAction1Pressed(
                                                        true,
                                                    )
                                                }
                                                onPressOut={() =>
                                                    setCenterAction1Pressed(
                                                        false,
                                                    )
                                                }
                                            />
                                        )}
                                    </HStack>
                                ) : (
                                    <HStack className="items-center gap-8">
                                        {centerActions[0].reanoIcon && (
                                            <ActionIconButtonClean
                                                name={
                                                    centerActions[0].reanoIcon
                                                }
                                                namePressed={
                                                    centerActions[0]
                                                        .reanoIconPressed
                                                }
                                                disabled={
                                                    centerActions[0].disabled
                                                }
                                                onPress={
                                                    centerActions[0].onPress
                                                }
                                                onPressIn={() =>
                                                    setCenterAction0Pressed(
                                                        true,
                                                    )
                                                }
                                                onPressOut={() =>
                                                    setCenterAction0Pressed(
                                                        false,
                                                    )
                                                }
                                            />
                                        )}
                                        {centerActions[1].reanoIcon && (
                                            <ActionIconButtonClean
                                                name={
                                                    centerActions[1].reanoIcon
                                                }
                                                namePressed={
                                                    centerActions[1]
                                                        .reanoIconPressed
                                                }
                                                disabled={
                                                    centerActions[1].disabled
                                                }
                                                onPress={
                                                    centerActions[1].onPress
                                                }
                                                onPressIn={() =>
                                                    setCenterAction1Pressed(
                                                        true,
                                                    )
                                                }
                                                onPressOut={() =>
                                                    setCenterAction1Pressed(
                                                        false,
                                                    )
                                                }
                                            />
                                        )}
                                    </HStack>
                                )}
                                {/* Labels row — outside the box, aligned to each icon */}
                                {(centerActions[0].label ||
                                    centerActions[1].label) && (
                                    <HStack
                                        className={
                                            centerActionsEnclosed
                                                ? "px-6 gap-8"
                                                : "gap-8"
                                        }
                                    >
                                        <Text
                                            style={[
                                                styles.label,
                                                styles.centerLabel,
                                                { flex: 1 },
                                                centerAction0Pressed &&
                                                    styles.centerLabelPressed,
                                            ]}
                                        >
                                            {centerActions[0].label ?? ""}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.label,
                                                styles.centerLabel,
                                                { flex: 1 },
                                                centerAction1Pressed &&
                                                    styles.centerLabelPressed,
                                            ]}
                                        >
                                            {centerActions[1].label ?? ""}
                                        </Text>
                                    </HStack>
                                )}
                            </VStack>
                        )}

                        {/* Right slot */}
                        <Box className="w-[60px] items-end">
                            {rightAction?.reanoIcon ? (
                                <VStack
                                    className="items-center"
                                    style={{ gap: 6 }}
                                >
                                    <ActionIconButtonOutlined
                                        name={rightAction.reanoIcon}
                                        namePressed={
                                            rightAction.reanoIconPressed
                                        }
                                        disabled={rightAction.disabled}
                                        onPress={rightAction.onPress}
                                        onPressIn={() =>
                                            setRightActionPressed(true)
                                        }
                                        onPressOut={() =>
                                            setRightActionPressed(false)
                                        }
                                    />
                                    {rightAction.label && (
                                        <Text
                                            style={[
                                                styles.label,
                                                rightActionPressed &&
                                                    styles.centerLabelPressed,
                                            ]}
                                        >
                                            {rightAction.label}
                                        </Text>
                                    )}
                                </VStack>
                            ) : rightAction?.icon ? (
                                <IoniconsFallback action={rightAction} />
                            ) : null}
                        </Box>
                    </HStack>
                </Box>
            </Box>
        );
    },
);

export default PreviewLayout;

const styles = StyleSheet.create({
    label: {
        fontSize: 11,
        color: reanoColors.neutral[100],
        fontFamily: "RethinkSans_600SemiBold",
    },
    centerLabel: {
        textAlign: "center",
    },
    centerLabelPressed: {
        color: reanoColors.main[100],
    },
    playOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: "center",
        alignItems: "center",
        zIndex: 10,
    },
});
