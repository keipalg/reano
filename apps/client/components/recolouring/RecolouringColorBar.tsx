import { useRecolouringStore } from "@/store/recolouringStore";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

type Props = {
    // Opens the color picker modal in the parent screen.
    onOpenPicker: () => void;
    // Opens the palette picker sheet in the parent screen.
    onOpenPalette: () => void;
    isPending: boolean;
    bottomInset?: number;
};

export default function RecolouringColorBar({
    onOpenPicker,
    onOpenPalette,
    isPending,
    bottomInset = 0,
}: Props) {
    const selectedColor = useRecolouringStore((state) => state.selectedColor);
    const setSelectedColor = useRecolouringStore(
        (state) => state.setSelectedColor,
    );
    const recentColors = useRecolouringStore((state) => state.recentColors);

    return (
        <View style={[styles.wrapper, { bottom: bottomInset }]}>
            {/* Visual container — owns the background, borderRadius, and margins */}
            <View style={styles.bar}>
                <View style={styles.barContent}>
                    {/* + button opens color picker modal */}
                    <TouchableOpacity
                        style={[styles.swatch, styles.swatchAdd]}
                        onPress={onOpenPicker}
                    >
                        <Ionicons name="add" size={22} color="#555" />
                    </TouchableOpacity>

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

                    <TouchableOpacity
                        style={[styles.swatch, styles.swatchPalette]}
                        onPress={onOpenPalette}
                    >
                        <ReanoIcon name="ir-palette" size={30} />
                    </TouchableOpacity>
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
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        bottom: 0,
        left: 28,
        right: 28,
        alignItems: "center",
    },
    bar: {
        marginBottom: 8,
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
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    swatchAdd: {
        backgroundColor: "#e5e7eb",
        alignItems: "center",
        justifyContent: "center",
    },
    swatchPalette: {
        backgroundColor: "transparent",
        borderWidth: 1.5,
        borderColor: "#000",
        alignItems: "center",
        justifyContent: "center",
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
