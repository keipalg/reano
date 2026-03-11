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
import { forwardRef } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

type Props = {
    name: ReanoIconName;
    namePressed?: ReanoIconName;
    iconSize?: number;
    onPress?: () => void;
    hitSlop?: number;
    style?: StyleProp<ViewStyle>;
};

const ActionIconButtonClean = forwardRef<View, Props>(
    function ActionIconButtonClean(
        { name, namePressed, iconSize = 24, onPress, hitSlop = 8, style },
        ref,
    ) {
        return (
            <Pressable
                ref={ref}
                onPress={onPress}
                hitSlop={hitSlop}
                style={style}
            >
                {({ pressed }) => (
                    <ReanoIcon
                        name={pressed && namePressed ? namePressed : name}
                        size={iconSize}
                    />
                )}
            </Pressable>
        );
    },
);

export default ActionIconButtonClean;
