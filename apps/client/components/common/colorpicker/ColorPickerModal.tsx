import PrimaryButton from "@/components/common/button/PrimaryButton";
import { useRef } from "react";
import type { Ref } from "react";
import {
    Pressable,
    StyleProp,
    StyleSheet,
    View,
    ViewStyle,
} from "react-native";
/**
 * scheduleOnRN bridges a call from the UI thread (worklet) to the JS thread.
 * reanimated-color-picker's onComplete fires as a worklet, so we use it to
 * safely call JS-thread callbacks (onColorChange, onConfirm) from the picker.
 *
 * onComplete fires on every finger-up (not during drag) — one canvas update
 * per gesture, keeping re-renders minimal.
 *
 * initialColor is stored in a ref so the picker's value prop stays stable and
 * does not reset the thumb position when the parent re-renders.
 *
 * Rendered as an absolutely-positioned overlay (not a React Native Modal) so
 * that sibling elements rendered after this component (e.g. RecolouringColorBar) can
 * appear on top without being covered.
 */
import { scheduleOnRN } from "react-native-worklets";
import ColorPicker, { HueSlider, Panel1 } from "reanimated-color-picker";

type Props = {
    ref?: Ref<View>;
    visible: boolean;
    initialColor: string;
    // Controls where the sheet appears on screen — the parent decides.
    // e.g. { bottom: colorBarHeight } to sit above a color bar.
    sheetStyle?: StyleProp<ViewStyle>;
    // Called on every finger-up while the picker is open (optional live preview).
    onColorChange?: (hex: string) => void;
    // Called with the confirmed colour when "Apply" is tapped.
    onConfirm: (hex: string) => void;
    // Called when the user cancels (tapping outside the sheet).
    onDismiss: () => void;
};

function ColorPickerModal({
    ref,
    visible,
    initialColor,
    sheetStyle,
    onColorChange,
    onConfirm,
    onDismiss,
}: Props) {
    // Stable ref so ColorPicker's value prop doesn't change between re-renders.
    const initialColorRef = useRef(initialColor);
    // Tracks the last colour picked via onComplete for use in onConfirm.
    const pickedColorRef = useRef(initialColor);

    // Keep refs in sync when the picker is opened with a new colour.
    if (visible && initialColorRef.current !== initialColor) {
        initialColorRef.current = initialColor;
        pickedColorRef.current = initialColor;
    }

    // Force-remount ColorPicker on each open so its Reanimated gesture handlers
    // are freshly initialized. Without this, the panel/slider can become
    // unresponsive after the picker has been opened and closed at least once.
    const openCountRef = useRef(0);
    const prevVisibleRef = useRef(visible);
    if (visible && !prevVisibleRef.current) {
        openCountRef.current += 1;
    }
    prevVisibleRef.current = visible;

    const handleComplete = (hex: string) => {
        pickedColorRef.current = hex;
        onColorChange?.(hex);
    };

    // Always rendered so the sheet ref is always attached and measurable —
    // this lets the spotlight appear simultaneously with the picker opening.
    // When hidden: opacity 0 + pointerEvents "none" keeps it invisible and non-interactive.
    return (
        <View
            style={[StyleSheet.absoluteFill, !visible && styles.hidden]}
            pointerEvents={visible ? "box-none" : "none"}
        >
            {/* Full-screen invisible tap area — dismisses when tapping outside */}
            <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />
            {/* Sheet — positioned by the parent via sheetStyle */}
            <View ref={ref} style={[styles.sheet, sheetStyle]}>
                {/*
                 * value uses the ref (not prop directly) so it stays stable
                 * and doesn't reset the picker's thumb on re-renders.
                 */}
                <ColorPicker
                    key={openCountRef.current}
                    value={initialColorRef.current}
                    onComplete={({ hex }) => {
                        "worklet";
                        scheduleOnRN(handleComplete, hex);
                    }}
                >
                    <View style={styles.pickerRow}>
                        <Panel1 style={styles.panel} />
                        <HueSlider vertical style={styles.hueBar} />
                    </View>
                </ColorPicker>
                <PrimaryButton
                    onPress={() => onConfirm(pickedColorRef.current)}
                >
                    Apply
                </PrimaryButton>
            </View>
        </View>
    );
}

export default ColorPickerModal;

const styles = StyleSheet.create({
    hidden: {
        opacity: 0,
    },
    sheet: {
        position: "absolute",
        left: 16,
        right: 16,
        backgroundColor: "#fff",
        borderRadius: 20,
        padding: 16,
        gap: 12,
        shadowColor: "#BCBCBC",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 15,
        elevation: 8,
    },
    pickerRow: {
        flexDirection: "row",
        gap: 12,
    },
    panel: {
        flex: 1,
        height: 260,
        borderRadius: 8,
    },
    hueBar: {
        width: 24,
        height: 260,
        borderRadius: 12,
    },
});
