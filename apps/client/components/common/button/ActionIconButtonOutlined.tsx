/**
 * A circular icon button with an outlined border.
 *
 * Default: transparent background, 2px neutral-100 border.
 * Pressed: main-0 background, 2px main-100 border, main-100 label color.
 *
 * Usage:
 *   <ActionIconButtonOutlined name="plus" namePressed="plus-active" borderStyle="dashed" size={40} onPress={onOpen} />
 *   <ActionIconButtonOutlined name="share" label="Share" onPress={onShare} />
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
    /** Border style of the outline. Defaults to "solid". */
    borderStyle?: "solid" | "dashed";
    /** Optional label rendered below the circle. */
    label?: string;
    /** Explicit circle diameter. When set, overrides padding-based sizing. */
    size?: number;
    iconSize?: number;
    disabled?: boolean;
    onPress?: () => void;
    onPressIn?: () => void;
    onPressOut?: () => void;
    hitSlop?: number;
    style?: StyleProp<ViewStyle>;
};

const ActionIconButtonOutlined = forwardRef<View, Props>(
    function ActionIconButtonOutlined(
        {
            name,
            namePressed,
            borderStyle = "solid",
            label,
            size,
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
                style={[styles.wrapper, style]}
            >
                {({ pressed }) => (
                    <>
                        <View
                            style={[
                                styles.circle,
                                { borderStyle },
                                size !== undefined && {
                                    width: size,
                                    height: size,
                                    padding: 0,
                                },
                                pressed
                                    ? styles.circlePressed
                                    : styles.circleDefault,
                            ]}
                        >
                            <ReanoIcon
                                name={
                                    pressed && namePressed ? namePressed : name
                                }
                                size={iconSize}
                            />
                        </View>
                        {label && (
                            <Text
                                style={[
                                    styles.label,
                                    pressed && styles.labelPressed,
                                ]}
                            >
                                {label}
                            </Text>
                        )}
                    </>
                )}
            </Pressable>
        );
    },
);

export default ActionIconButtonOutlined;

const styles = StyleSheet.create({
    wrapper: {
        alignItems: "center",
        gap: 4,
    },
    circle: {
        padding: 8,
        borderRadius: 1000,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
    },
    circleDefault: {
        backgroundColor: "transparent",
        borderColor: reanoColors.neutral[100],
    },
    circlePressed: {
        backgroundColor: reanoColors.main[0],
        borderColor: reanoColors.main[100],
    },
    label: {
        fontSize: 11,
        color: reanoColors.neutral[100],
        fontFamily: "RethinkSans_600SemiBold",
    },
    labelPressed: {
        color: reanoColors.main[100],
    },
});
