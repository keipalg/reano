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
const DEFAULT_padding = 8;
const TOOLTIP_GAP = 12;

export function SpotlightOverlay() {
    const {
        isVisible,
        measurements,
        secondaryMeasurements,
        content,
        options,
        hide,
    } = useSpotlightStore();
    const borderRadius = options.borderRadius ?? 20;
    const secondaryBorderRadius = options.secondaryBorderRadius ?? borderRadius;
    const padding = options.spotlightPadding ?? DEFAULT_padding;

    const mergedMeasurements =
        options.mergeHighlights && measurements && secondaryMeasurements
            ? (() => {
                  const minX = Math.min(measurements.x, secondaryMeasurements.x);
                  const minY = Math.min(measurements.y, secondaryMeasurements.y);
                  const maxX = Math.max(measurements.x + measurements.width, secondaryMeasurements.x + secondaryMeasurements.width);
                  const maxY = Math.max(measurements.y + measurements.height, secondaryMeasurements.y + secondaryMeasurements.height);
                  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
              })()
            : null;
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();

    const isRich = Boolean(content.title);

    const handleOverlayPress = () => {
        options?.beforeHide?.();
        hide();
        options?.afterHide?.();
    };

    const tooltipPosition = options?.tooltipPosition ?? "below";

    // Width: explicit override → rich matches target → simple uses fixed width
    // Capped at screenWidth - 64 so there is always 32px clearance on each side.
    const tooltipWidth = Math.min(
        options?.tooltipWidth ??
            (measurements
                ? isRich
                    ? measurements.width
                    : SIMPLE_TOOLTIP_WIDTH
                : SIMPLE_TOOLTIP_WIDTH),
        screenWidth - 64,
    );

    // Horizontal centre of the target, clamped to 32px from each edge
    const centeredLeft = measurements
        ? Math.max(
              32,
              Math.min(
                  measurements.x + measurements.width / 2 - tooltipWidth / 2,
                  screenWidth - tooltipWidth - 32,
              ),
          )
        : 0;

    // Rich tooltip: aligned with target; simple: centered on target — both clamped to 32px edges
    const tooltipLeft = measurements
        ? (isRich
              ? Math.max(
                    32,
                    Math.min(measurements.x, screenWidth - tooltipWidth - 32),
                )
              : centeredLeft) + (options?.offsetX ?? 0)
        : 0;

    // When right-aligned, pin the tooltip's right edge to the cutout's right edge (measurements + padding).
    // Using `right` avoids needing to know the tooltip width at calculation time.
    const tooltipRight = measurements
        ? screenWidth - (measurements.x + measurements.width + padding) + (options?.offsetX ?? 0)
        : 0;

    // Vertical centre of the target for left/right placement
    const targetCentreY = measurements
        ? measurements.y + measurements.height / 2
        : 0;

    const isRightAligned = options?.tooltipAlign === "right";

    // TODO - add restriction to not go out of safe area for vertical, because horizontal we already restrict 32px
    const tooltipPositionStyle = (() => {
        if (!measurements) return { top: 0, left: 0 };
        const gap = padding + TOOLTIP_GAP + (options?.tooltipOffset ?? 0);
        switch (tooltipPosition) {
            case "above":
                return {
                    bottom:
                        screenHeight -
                        measurements.y +
                        gap -
                        (options?.offsetY ?? 0),
                    ...(isRightAligned ? { right: tooltipRight } : { left: tooltipLeft }),
                };
            case "left":
                return {
                    top: targetCentreY - 40 + (options?.offsetY ?? 0),
                    right:
                        screenWidth -
                        measurements.x +
                        gap -
                        (options?.offsetX ?? 0),
                };
            case "right":
                return {
                    top: targetCentreY - 40 + (options?.offsetY ?? 0),
                    left:
                        measurements.x +
                        measurements.width +
                        gap +
                        (options?.offsetX ?? 0),
                };
            case "below":
            default:
                return {
                    top:
                        measurements.y +
                        measurements.height +
                        gap +
                        (options?.offsetY ?? 0),
                    ...(isRightAligned ? { right: tooltipRight } : { left: tooltipLeft }),
                };
        }
    })();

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
                    <Pressable
                        className="absolute inset-0"
                        onPress={handleOverlayPress}
                    >
                        <Svg width={screenWidth} height={screenHeight}>
                            <Defs>
                                <SvgMask id="spotlight-mask">
                                    <Rect
                                        x="0"
                                        y="0"
                                        width={screenWidth}
                                        height={screenHeight}
                                        fill="white"
                                    />
                                    {mergedMeasurements ? (
                                        <Rect
                                            x={mergedMeasurements.x - padding}
                                            y={mergedMeasurements.y - padding}
                                            width={mergedMeasurements.width + padding * 2}
                                            height={mergedMeasurements.height + padding * 2}
                                            rx={borderRadius}
                                            fill="black"
                                        />
                                    ) : (
                                        <>
                                            <Rect
                                                x={measurements.x - padding}
                                                y={measurements.y - padding}
                                                width={measurements.width + padding * 2}
                                                height={measurements.height + padding * 2}
                                                rx={borderRadius}
                                                fill="black"
                                            />
                                            {/* Optional second cutout */}
                                            {secondaryMeasurements && (
                                                <Rect
                                                    x={secondaryMeasurements.x - padding}
                                                    y={secondaryMeasurements.y - padding}
                                                    width={secondaryMeasurements.width + padding * 2}
                                                    height={secondaryMeasurements.height + padding * 2}
                                                    rx={secondaryBorderRadius}
                                                    fill="black"
                                                />
                                            )}
                                        </>
                                    )}
                                </SvgMask>
                                {/* Glow mask: clips strokes to only show outside the cutouts */}
                                <SvgMask id="glow-mask">
                                    <Rect
                                        x="0"
                                        y="0"
                                        width={screenWidth}
                                        height={screenHeight}
                                        fill="white"
                                    />
                                    {mergedMeasurements ? (
                                        <Rect
                                            x={mergedMeasurements.x - padding}
                                            y={mergedMeasurements.y - padding}
                                            width={mergedMeasurements.width + padding * 2}
                                            height={mergedMeasurements.height + padding * 2}
                                            rx={borderRadius}
                                            fill="black"
                                        />
                                    ) : (
                                        <>
                                            <Rect
                                                x={measurements.x - padding}
                                                y={measurements.y - padding}
                                                width={measurements.width + padding * 2}
                                                height={measurements.height + padding * 2}
                                                rx={borderRadius}
                                                fill="black"
                                            />
                                            {secondaryMeasurements && (
                                                <Rect
                                                    x={secondaryMeasurements.x - padding}
                                                    y={secondaryMeasurements.y - padding}
                                                    width={secondaryMeasurements.width + padding * 2}
                                                    height={secondaryMeasurements.height + padding * 2}
                                                    rx={secondaryBorderRadius}
                                                    fill="black"
                                                />
                                            )}
                                        </>
                                    )}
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
                            {/* Glow ring */}
                            {[
                                { w: 28, o: 0.03 },
                                { w: 22, o: 0.06 },
                                { w: 16, o: 0.1 },
                                { w: 11, o: 0.14 },
                                { w: 6, o: 0.17 },
                                { w: 2, o: 0.08 },
                            ].map(({ w, o }) => {
                                const m = mergedMeasurements ?? measurements;
                                return (
                                    <Rect
                                        key={w}
                                        x={m.x - padding}
                                        y={m.y - padding}
                                        width={m.width + padding * 2}
                                        height={m.height + padding * 2}
                                        rx={borderRadius}
                                        fill="none"
                                        stroke="#334EAC"
                                        strokeWidth={w}
                                        strokeOpacity={o}
                                        mask="url(#glow-mask)"
                                    />
                                );
                            })}
                            {/* Secondary glow ring — only when not merged */}
                            {!mergedMeasurements && secondaryMeasurements &&
                                [
                                    { w: 28, o: 0.03 },
                                    { w: 22, o: 0.06 },
                                    { w: 16, o: 0.1 },
                                    { w: 11, o: 0.14 },
                                    { w: 6, o: 0.17 },
                                    { w: 2, o: 0.08 },
                                ].map(({ w, o }) => (
                                    <Rect
                                        key={`s${w}`}
                                        x={secondaryMeasurements.x - padding}
                                        y={secondaryMeasurements.y - padding}
                                        width={secondaryMeasurements.width + padding * 2}
                                        height={secondaryMeasurements.height + padding * 2}
                                        rx={secondaryBorderRadius}
                                        fill="none"
                                        stroke="#334EAC"
                                        strokeWidth={w}
                                        strokeOpacity={o}
                                        mask="url(#glow-mask)"
                                    />
                                ))}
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
                        className="absolute bg-reano-blue-0 rounded-lg shadow-reano-tooltip"
                        style={{
                            ...tooltipPositionStyle,
                            width: tooltipWidth,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                        }}
                        pointerEvents="none"
                    >
                        {isRich ? (
                            <VStack space="xs">
                                <HStack space="sm" className="items-center">
                                    <InfoIcon />
                                    <Text
                                        className="flex-1 text-typography-900 text-reano-body-secondary-medium leading-lh20"
                                        style={{ letterSpacing: 0.10 }}
                                    >
                                        {content.title}
                                    </Text>
                                </HStack>
                                <Text
                                    className="text-typography-500 text-reano-body-secondary-medium leading-lh20"
                                    style={{ letterSpacing: 0.10 }}
                                >
                                    {content.text}
                                </Text>
                            </VStack>
                        ) : (
                            <HStack className="items-start" style={{ gap: 8 }}>
                                <InfoIcon />
                                <Text
                                    className="flex-1 text-typography-900 text-reano-body-secondary-medium leading-lh20"
                                    style={{ letterSpacing: 0.10 }}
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
