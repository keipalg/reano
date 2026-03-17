import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ReactNode, Ref } from "react";

/**
 * Positioned container: absolute, right side of the screen, stacks rows
 * vertically with right-alignment so label pills extend to the left.
 */
export function TopBarControlsContainer({ children }: { children: ReactNode }) {
    const { top } = useSafeAreaInsets();
    return (
        <View
            className="absolute right-8 gap-3 z-10 items-end"
            style={{ top: top + 16 }}
        >
            {children}
        </View>
    );
}

/**
 * Single toolbar row: optional label pill on the left + button on the right.
 * Attach the button as children.
 */
export function ToolbarRow({
    ref,
    labelRef,
    label,
    showLabel,
    dim,
    children,
}: {
    ref?: Ref<View>;
    /** Optional ref attached to the label pill View, e.g. for spotlight targeting. */
    labelRef?: Ref<View>;
    label: string;
    showLabel?: boolean;
    /** When true, dims the entire row (pill + button) to the disabled opacity. */
    dim?: boolean;
    children: ReactNode;
}) {
    return (
        <View
            ref={ref}
            className={`flex-row items-center gap-2.5${dim ? " opacity-35" : ""}`}
        >
            {showLabel && (
                <View
                    ref={labelRef}
                    className="bg-reano-neutral-30 rounded-full w-[98px] h-[23px] items-center justify-center"
                >
                    <Text className="text-reano-helper font-reano-sans text-reano-neutral-100">
                        {label}
                    </Text>
                </View>
            )}
            {children}
        </View>
    );
}
