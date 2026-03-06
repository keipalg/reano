"use client";
import React from "react";
import { Pressable, View, useWindowDimensions } from "react-native";
import Svg, { Defs, Mask as SvgMask, Rect } from "react-native-svg";
import InfoIcon from "@/components/common/InfoIcon";
import {
    AnimatePresence,
    Motion,
    MotionComponentProps,
} from "@legendapp/motion";
import type { ViewStyle } from "react-native";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { useSpotlightStore } from "@/store/spotlightStore";

type IMotionViewProps = React.ComponentProps<typeof View> &
    MotionComponentProps<typeof View, ViewStyle, unknown, unknown, unknown>;

const MotionView = Motion.View as React.ComponentType<IMotionViewProps>;

const SIMPLE_TOOLTIP_WIDTH = 228;
const SPOTLIGHT_PADDING = 8;
const TOOLTIP_GAP = 12;

export function SpotlightOverlay() {
    const { isVisible, measurements, content, options, hide } =
        useSpotlightStore();
    const borderRadius = options.borderRadius ?? 20;
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();

    const isRich = Boolean(content.title);

    const handleOverlayPress = () => {
        options?.beforeHide?.();
        hide();
        options?.afterHide?.();
    };

    // Rich tooltip: aligned with and same width as the target card
    // Simple tooltip: 228px wide, centered on target
    const tooltipLeft = measurements
        ? isRich
            ? measurements.x
            : Math.max(
                8,
                Math.min(
                    measurements.x +
                    measurements.width / 2 -
                    SIMPLE_TOOLTIP_WIDTH / 2,
                    screenWidth - SIMPLE_TOOLTIP_WIDTH - 8,
                ),
            ) + (options?.offsetX ?? 0)
        : 0;

    const tooltipWidth = measurements
        ? isRich
            ? measurements.width
            : SIMPLE_TOOLTIP_WIDTH
        : SIMPLE_TOOLTIP_WIDTH;

    const tooltipTop = measurements
        ? measurements.y + measurements.height + SPOTLIGHT_PADDING + TOOLTIP_GAP + (options?.offsetY ?? 0)
        : 0;

    return (
        <AnimatePresence>
            {isVisible && measurements && (
                <MotionView
                    key="spotlight"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "timing", duration: 250 }}
                    className="absolute inset-0"
                >
                    {/* Dimmed backdrop with spotlight cutout — tap anywhere to dismiss */}
                    <Pressable className="absolute inset-0" onPress={handleOverlayPress}>
                        <Svg width={screenWidth} height={screenHeight}>
                            <Defs>
                                <SvgMask id="spotlight-mask">
                                    {/* White = keep overlay opaque */}
                                    <Rect
                                        x="0"
                                        y="0"
                                        width={screenWidth}
                                        height={screenHeight}
                                        fill="white"
                                    />
                                    {/* Black = cut a transparent hole over the target */}
                                    <Rect
                                        x={measurements.x - SPOTLIGHT_PADDING}
                                        y={measurements.y - SPOTLIGHT_PADDING}
                                        width={
                                            measurements.width +
                                            SPOTLIGHT_PADDING * 2
                                        }
                                        height={
                                            measurements.height +
                                            SPOTLIGHT_PADDING * 2
                                        }
                                        rx={borderRadius}
                                        fill="black"
                                    />
                                </SvgMask>
                            </Defs>
                            <Rect
                                x="0"
                                y="0"
                                width={screenWidth}
                                height={screenHeight}
                                fill="rgba(0,0,0,0.5)"
                                mask="url(#spotlight-mask)"
                            />
                        </Svg>
                    </Pressable>

                    {/* Tooltip bubble — spring in independently of backdrop */}
                    <MotionView
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{
                            type: "spring",
                            damping: 18,
                            stiffness: 250,
                            opacity: { type: "timing", duration: 200 },
                        }}
                        className="absolute bg-reano-blue-0 rounded-lg py-3 px-4 shadow-reano-tooltip"
                        style={{
                            left: tooltipLeft,
                            top: tooltipTop,
                            width: tooltipWidth,
                        }}
                        pointerEvents="none"
                    >
                        {isRich ? (
                            // Rich variant: icon + title row, then body text
                            <VStack space="xs">
                                <HStack space="sm" className="items-center">
                                    <InfoIcon />
                                    <Text
                                        bold
                                        className="flex-1 text-typography-900 text-base"
                                    >
                                        {content.title}
                                    </Text>
                                </HStack>
                                <Text size="sm" className="text-typography-500">
                                    {content.text}
                                </Text>
                            </VStack>
                        ) : (
                            // Simple variant: icon + single line
                            <HStack space="sm" className="items-start">
                                <InfoIcon />
                                <Text
                                    size="sm"
                                    bold
                                    className="flex-1 text-typography-900"
                                >
                                    {content.text}
                                </Text>
                            </HStack>
                        )}
                    </MotionView>
                </MotionView>
            )}
        </AnimatePresence>
    );
}
