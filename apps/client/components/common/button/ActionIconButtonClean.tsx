/**
 * A bare icon button with no background, border, or container.
 * The caller is fully responsible for layout and positioning.
 *
 * Pressed: swaps to namePressed icon if provided.
 *
 * Usage:
 *   <ActionIconButtonClean name="close" namePressed="close-active" onPress={onClose} />
 *   <ActionIconButtonClean name="ir-palette" iconSize={30} style={styles.paletteButton} onPress={onOpen} />
 */
import {
    ReanoIcon,
    type ReanoIconName,
} from "@/components/common/icons/ReanoIcon";
import { reanoColors } from "@/constants/colors";
import { forwardRef } from "react";
import {
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";

type Props = {
    name: ReanoIconName;
    namePressed?: ReanoIconName;
    /** Optional label rendered below the icon. */
    label?: string;
    iconSize?: number;
    disabled?: boolean;
    onPress?: () => void;
    onPressIn?: () => void;
    onPressOut?: () => void;
    hitSlop?: number;
    style?: StyleProp<ViewStyle>;
};

const ActionIconButtonClean = forwardRef<View, Props>(
    function ActionIconButtonClean(
        {
            name,
            namePressed,
            label,
            iconSize = 24,
            disabled,
            onPress,
            onPressIn,
            onPressOut,
            hitSlop = 8,
            style,
        },
        ref,
    ) {
        return (
            <Pressable
                ref={ref}
                onPress={onPress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                disabled={disabled}
                hitSlop={hitSlop}
                style={({ pressed }) => [
                    label ? styles.wrapper : undefined,
                    style,
                    pressed && !namePressed ? { opacity: 0.5 } : undefined,
                ]}
            >
                {({ pressed }) => (
                    <>
                        <ReanoIcon
                            name={pressed && namePressed ? namePressed : name}
                            size={iconSize}
                        />
                        {label && <Text style={styles.label}>{label}</Text>}
                    </>
                )}
            </Pressable>
        );
    },
);

export default ActionIconButtonClean;

const styles = StyleSheet.create({
    wrapper: {
        alignItems: "center",
        gap: 4,
    },
    label: {
        fontSize: 11,
        color: reanoColors.neutral[100],
        fontFamily: "RethinkSans_600SemiBold",
    },
});
