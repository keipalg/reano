/**
 * A circular icon button with a filled background.
 *
 * Default: neutral-30 @ 80% grey background.
 * Pressed: main-0 (light orange) background.
 *
 * Usage:
 *   <ActionIconButtonFilled name="back" namePressed="back-active" onPress={router.back} />
 *   <ActionIconButtonFilled name="close" size={48} iconSize={20} onPress={onClose} />
 *
 * Used by: BackButton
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
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";

type Props = {
    name: ReanoIconName;
    namePressed?: ReanoIconName;
    /** Explicit circle diameter. When set, overrides padding-based sizing. */
    size?: number;
    iconSize?: number;
    onPress?: () => void;
    disabled?: boolean;
    hitSlop?: number;
    style?: StyleProp<ViewStyle>;
};

const ActionIconButtonFilled = forwardRef<View, Props>(
    function ActionIconButtonFilled(
        { name, namePressed, size, iconSize = 24, onPress, disabled, hitSlop = 8, style },
        ref,
    ) {
        return (
            <Pressable
                ref={ref}
                onPress={onPress}
                disabled={disabled}
                hitSlop={hitSlop}
                style={style}
            >
                {({ pressed }) => (
                    <View
                        style={[
                            styles.circle,
                            size !== undefined && {
                                width: size,
                                height: size,
                                padding: 0,
                                alignItems: "center",
                                justifyContent: "center",
                            },
                            pressed && styles.circlePressed,
                        ]}
                    >
                        <ReanoIcon
                            name={pressed && namePressed ? namePressed : name}
                            size={iconSize}
                        />
                    </View>
                )}
            </Pressable>
        );
    },
);

export default ActionIconButtonFilled;

const styles = StyleSheet.create({
    circle: {
        padding: 8,
        borderRadius: 1000,
        backgroundColor: reanoColors.neutral[30] + "cc", // neutral-30 @ 80%
    },
    circlePressed: {
        backgroundColor: reanoColors.main[0],
    },
});
