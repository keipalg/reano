import React, { useEffect, useCallback } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    Easing,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Text } from "@/components/ui/text";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { useToastStore, type ToastVariant } from "@/store/toastStore";

const AUTO_DISMISS_MS = 3000;
const DISMISS_THRESHOLD = -50;
const OFFSCREEN_Y = -150;

const VARIANT_CONFIG: Record<
    ToastVariant,
    {
        containerClass: string;
        iconName: "check" | "caution" | "info";
        iconColor: string;
        textClass: string;
    }
> = {
    success: {
        containerClass: "bg-reano-green-0 border-l-reano-green-100",
        iconName: "check",
        iconColor: "#408f45",
        textClass: "text-reano-green-100",
    },
    warning: {
        containerClass: "bg-reano-yellow-0 border-l-reano-yellow-100",
        iconName: "caution",
        iconColor: "#ff9500",
        textClass: "text-reano-yellow-100",
    },
    neutral: {
        containerClass: "bg-reano-blue-0 border-l-reano-blue-100",
        iconName: "info",
        iconColor: "#334eac",
        textClass: "text-reano-blue-100",
    },
};

export function Toast() {
    const { message, variant, dismiss } = useToastStore();
    const insets = useSafeAreaInsets();
    const translateY = useSharedValue(OFFSCREEN_Y);
    const opacity = useSharedValue(0);

    const config = VARIANT_CONFIG[variant];

    const animateOut = useCallback(() => {
        translateY.value = withTiming(
            OFFSCREEN_Y,
            { duration: 250 },
            (finished) => {
                if (finished) scheduleOnRN(dismiss);
            },
        );
        opacity.value = withTiming(0, { duration: 200 });
    }, [dismiss]);

    useEffect(() => {
        if (!message) return;

        translateY.value = OFFSCREEN_Y;
        opacity.value = 0;
        translateY.value = withTiming(0, {
            duration: 300,
            easing: Easing.out(Easing.cubic),
        });
        opacity.value = withTiming(1, { duration: 200 });

        const timer = setTimeout(animateOut, AUTO_DISMISS_MS);
        return () => clearTimeout(timer);
    }, [message]);

    const pan = Gesture.Pan()
        .onChange((e) => {
            if (e.translationY < 0) {
                translateY.value = e.translationY;
                opacity.value = Math.max(0, 1 + e.translationY / 100);
            }
        })
        .onEnd((e) => {
            if (e.translationY < DISMISS_THRESHOLD || e.velocityY < -600) {
                translateY.value = withTiming(
                    OFFSCREEN_Y,
                    { duration: 200 },
                    (finished) => {
                        if (finished) scheduleOnRN(dismiss);
                    },
                );
                opacity.value = withTiming(0, { duration: 150 });
            } else {
                translateY.value = withTiming(0, {
                    duration: 200,
                    easing: Easing.out(Easing.cubic),
                });
                opacity.value = withTiming(1, { duration: 150 });
            }
        });

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [{ translateY: translateY.value }],
    }));

    if (!message) return null;

    return (
        <GestureDetector gesture={pan}>
            <Animated.View
                className={`absolute left-[32px] right-[32px] h-[48px] flex-row items-center gap-2 border-l-2 rounded-lg px-4 shadow-reano-default z-[999] ${config.containerClass}`}
                style={[{ top: insets.top + 12 }, animatedStyle]}
            >
                <ReanoIcon
                    name={config.iconName}
                    size={20}
                    color={config.iconColor}
                />
                <Text
                    size="md"
                    className={`flex-1 font-medium ${config.textClass}`}
                >
                    {message}
                </Text>
            </Animated.View>
        </GestureDetector>
    );
}
