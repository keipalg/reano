import { useRecolouringStore } from "@/store/recolouringStore";
import { Ionicons } from "@expo/vector-icons";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
    // Opens the color picker modal in the parent screen.
    onOpenPicker: () => void;
    isPending: boolean;
};

export default function RecolouringColorBar({
    onOpenPicker,
    isPending,
}: Props) {
    const { bottom } = useSafeAreaInsets();
    const selectedColor = useRecolouringStore((state) => state.selectedColor);
    const setSelectedColor = useRecolouringStore(
        (state) => state.setSelectedColor,
    );
    const recentColors = useRecolouringStore((state) => state.recentColors);

    return (
        <View style={[styles.wrapper, { paddingBottom: bottom }]}>
            {/* Visual container — owns the background, borderRadius, and margins */}
            <View style={styles.bar}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.barContent}
                >
                    {/* + button opens color picker modal */}
                    <TouchableOpacity
                        style={[styles.swatch, styles.swatchAdd]}
                        onPress={onOpenPicker}
                    >
                        <Ionicons name="add" size={22} color="#555" />
                    </TouchableOpacity>

                    {/* Colour swatches — placeholder circles if suggest colors API is pending */}
                    {recentColors.length === 0 ? (
                        <View style={styles.loadingContainer}>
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

                    {/* TODO: onSelectPalette — opens a bottom sheet showing the user's existing
                        style boards so they can pick a palette from one to populate the swatches. */}
                    <TouchableOpacity style={[styles.swatch, styles.swatchAdd]}>
                        <Ionicons
                            name="color-palette-outline"
                            size={22}
                            color="#555"
                        />
                    </TouchableOpacity>
                </ScrollView>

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
        left: 0,
        right: 0,
    },
    bar: {
        marginHorizontal: 8,
        marginBottom: 8,
        borderRadius: 12,
        backgroundColor: "rgba(255,255,255,0.9)",
        overflow: "hidden",
    },
    barContent: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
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
    swatchPlaceholder: {
        backgroundColor: "#e5e7eb",
    },
    swatchSelected: {
        borderWidth: 3,
        borderColor: "#000",
    },
    loadingContainer: {
        flexDirection: "row",
        gap: 12,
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
