import { useRecolouringStore } from "@/store/recolouringStore";
import { forwardRef, useMemo, useState } from "react";
import {
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { reanoColors } from "@/constants/colors";
import ActionIconButtonOutlined from "@/components/common/button/ActionIconButtonOutlined";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import type { RefObject } from "react";

type Props = {
    // Opens the color picker modal in the parent screen.
    onOpenPicker: () => void;
    // Opens the palette picker sheet in the parent screen.
    onOpenPalette: () => void;
    isPending: boolean;
    bottomInset?: number;
    // Optional ref to the + button, used to spotlight it during onboarding.
    addButtonRef?: RefObject<View | null>;
    // Optional ref to the palette button, used to spotlight it during onboarding.
    paletteButtonRef?: RefObject<View | null>;
};

const RecolouringColorBar = forwardRef<View, Props>(
    function RecolouringColorBar(
        {
            onOpenPicker,
            onOpenPalette,
            isPending,
            bottomInset = 0,
            addButtonRef,
            paletteButtonRef,
        },
        ref,
    ) {
        const selectedColor = useRecolouringStore(
            (state) => state.selectedColor,
        );
        const setSelectedColor = useRecolouringStore(
            (state) => state.setSelectedColor,
        );
        const recentColors = useRecolouringStore((state) => state.recentColors);

        const [barWidth, setBarWidth] = useState(0);
        const [paletteWidth, setPaletteWidth] = useState(0);

        // When all 5 swatches are showing, shrink the gap so the row always
        // has exactly 10 px of padding on each side. Otherwise use the default 8.
        const computedGap = useMemo(() => {
            if (
                recentColors.length !== 5 ||
                barWidth === 0 ||
                paletteWidth === 0
            )
                return 8;
            // 7 items (+ btn + 5 swatches + palette) → 6 gaps
            const available = barWidth - 20 - 6 * ITEM_SIZE - paletteWidth;
            return Math.min(8, Math.max(0, available / 6));
        }, [recentColors.length, barWidth, paletteWidth]);

        const computedPaddingH = recentColors.length === 5 ? 10 : 12;

        return (
            <View
                style={[styles.wrapper, { bottom: Math.min(bottomInset, 32) }]}
            >
                {/* Visual container — owns the background, borderRadius, and margins */}
                <View
                    ref={ref}
                    style={[
                        styles.bar,
                        recentColors.length === 5 && { alignSelf: "stretch" },
                    ]}
                    onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
                >
                    <View
                        style={[
                            styles.barContent,
                            {
                                gap: computedGap,
                                paddingHorizontal: computedPaddingH,
                            },
                        ]}
                    >
                        {/* + button opens color picker modal */}
                        <ActionIconButtonOutlined
                            ref={addButtonRef}
                            name="plus"
                            namePressed="plus-active"
                            size={ITEM_SIZE}
                            borderStyle="dashed"
                            onPress={onOpenPicker}
                        />

                        {/* Colour swatches — placeholder circles if no colors yet */}
                        {recentColors.length === 0 ? (
                            <View style={styles.placeholderRow}>
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <View
                                        key={i}
                                        style={[
                                            styles.swatch,
                                            styles.swatchPlaceholder,
                                        ]}
                                    />
                                ))}
                            </View>
                        ) : (
                            recentColors.map((hex) => (
                                <TouchableOpacity
                                    key={hex}
                                    style={[
                                        styles.swatch,
                                        { backgroundColor: hex },
                                        selectedColor === hex &&
                                            styles.swatchSelected,
                                    ]}
                                    onPress={() => setSelectedColor(hex)}
                                />
                            ))
                        )}

                        <Pressable
                            ref={paletteButtonRef}
                            style={styles.paletteButton}
                            onPress={onOpenPalette}
                            onLayout={(e) =>
                                setPaletteWidth(e.nativeEvent.layout.width)
                            }
                        >
                            {({ pressed }) => (
                                <>
                                    <ReanoIcon
                                        name={
                                            pressed
                                                ? "ir-palette-active"
                                                : "ir-palette"
                                        }
                                        size={30}
                                    />
                                    <Text
                                        style={[
                                            styles.paletteLabel,
                                            pressed &&
                                                styles.paletteLabelPressed,
                                        ]}
                                    >
                                        Palette
                                    </Text>
                                </>
                            )}
                        </Pressable>
                    </View>

                    {/* Loading overlay — covers the whole bar (border radius handled by overflow:hidden on bar) */}
                    {isPending && (
                        <View style={styles.loadingOverlay}>
                            <Text style={styles.loadingText}>
                                Getting color suggestions...
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        );
    },
);

export default RecolouringColorBar;

const ITEM_SIZE = 44;

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        bottom: 0,
        left: 32,
        right: 32,
        alignItems: "center",
    },
    bar: {
        borderRadius: 12,
        backgroundColor: "rgba(255,255,255,0.9)",
        overflow: "hidden",
    },
    barContent: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 12,
        paddingVertical: 12,
        gap: 8,
    },
    swatch: {
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderRadius: 1000,
    },
    swatchPlaceholder: {
        backgroundColor: "#e5e7eb",
    },
    swatchSelected: {
        borderWidth: 3,
        borderColor: "#000",
    },
    placeholderRow: {
        flexDirection: "row",
        gap: 16,
    },
    paletteButton: {
        alignItems: "center",
        gap: 1,
    },
    paletteLabel: {
        fontSize: 12,
        color: reanoColors.neutral[100],
        fontFamily: "RethinkSans_600SemiBold",
    },
    paletteLabelPressed: {
        color: reanoColors.main[100],
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.85)",
    },
    loadingText: {
        fontSize: 13,
        color: "#374151",
    },
});
