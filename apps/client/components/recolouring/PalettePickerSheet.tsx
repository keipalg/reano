import GorhomBottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { forwardRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useVbColorPalettes } from "@/hooks/recolouring/useVbColorPalettes";
import { useRecolouringStore } from "@/store/recolouringStore";

const PLACEHOLDER_COUNT = 5;

function DragHandle() {
    return (
        <View style={styles.dragHandleContainer}>
            <View style={styles.dragHandle} />
        </View>
    );
}

const PalettePickerSheet = forwardRef<GorhomBottomSheet>((_, ref) => {
    const { data: boards, isLoading } = useVbColorPalettes();
    const manualColors = useRecolouringStore((state) => state.manualColors);
    const suggestedColors = useRecolouringStore(
        (state) => state.suggestedColors,
    );
    const setSelectedColor = useRecolouringStore(
        (state) => state.setSelectedColor,
    );
    const setRecentColors = useRecolouringStore(
        (state) => state.setRecentColors,
    );

    const sheetRef = ref as React.RefObject<GorhomBottomSheet>;

    const handleSelectPalette = (colors: string[]) => {
        setRecentColors(colors.slice(0, 5));
        setSelectedColor(colors[0]);
        sheetRef.current?.close();
    };

    return (
        <GorhomBottomSheet
            ref={ref}
            snapPoints={["65%"]}
            index={-1}
            handleComponent={DragHandle}
            enableDynamicSizing={false}
            enablePanDownToClose={true}
        >
            <BottomSheetScrollView contentContainerStyle={styles.content}>
                {/* Recently Added — hidden when empty */}
                {manualColors.length > 0 && (
                    <>
                        <Text style={styles.sectionTitle}>Recently Added</Text>
                        <TouchableOpacity
                            style={styles.paletteRow}
                            onPress={() => handleSelectPalette(manualColors)}
                        >
                            {manualColors.map((hex) => (
                                <View
                                    key={hex}
                                    style={[
                                        styles.swatch,
                                        { backgroundColor: hex },
                                    ]}
                                />
                            ))}
                        </TouchableOpacity>
                    </>
                )}

                {/* Suggested Colors */}
                <Text style={styles.sectionTitle}>Suggested Colors</Text>
                {!suggestedColors || suggestedColors.length === 0 ? (
                    <View style={styles.paletteRow}>
                        {Array.from({ length: PLACEHOLDER_COUNT }).map(
                            (_, i) => (
                                <View
                                    key={i}
                                    style={[
                                        styles.swatch,
                                        styles.swatchPlaceholder,
                                    ]}
                                />
                            ),
                        )}
                    </View>
                ) : (
                    <TouchableOpacity
                        style={styles.paletteRow}
                        onPress={() => handleSelectPalette(suggestedColors)}
                    >
                        {suggestedColors.map((hex) => (
                            <View
                                key={hex}
                                style={[
                                    styles.swatch,
                                    { backgroundColor: hex },
                                ]}
                            />
                        ))}
                    </TouchableOpacity>
                )}

                {/* Style Board Palettes */}
                <Text style={styles.boardTitle}>Style Board Palettes</Text>
                {isLoading ? (
                    <Text style={styles.emptyText}>Loading...</Text>
                ) : !boards || boards.length === 0 ? (
                    <Text style={styles.emptyText}>
                        No style boards with colors yet.
                    </Text>
                ) : (
                    boards.map((board) => (
                        <TouchableOpacity
                            key={board.id}
                            style={styles.boardRow}
                            onPress={() => handleSelectPalette(board.colors)}
                        >
                            <Text style={styles.sectionTitle}>
                                {board.title}
                            </Text>
                            <View style={styles.paletteRow}>
                                {board.colors.map((hex) => (
                                    <View
                                        key={hex}
                                        style={[
                                            styles.swatch,
                                            { backgroundColor: hex },
                                        ]}
                                    />
                                ))}
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </BottomSheetScrollView>
        </GorhomBottomSheet>
    );
});

PalettePickerSheet.displayName = "PalettePickerSheet";

export default PalettePickerSheet;

const styles = StyleSheet.create({
    dragHandleContainer: {
        backgroundColor: "#fff",
        paddingTop: 12,
        paddingBottom: 4,
    },
    dragHandle: {
        width: 40,
        height: 4,
        backgroundColor: "#d1d5db",
        borderRadius: 2,
        alignSelf: "center",
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 32,
        gap: 12,
    },
    sectionTitle: {
        fontSize: 13,
        fontFamily: "RethinkSans_600SemiBold",
        color: "#6b7280",
        marginTop: 8,
        letterSpacing: 0.5,
    },
    paletteRow: {
        flexDirection: "row",
        gap: 10,
        flexWrap: "wrap",
    },
    swatch: {
        width: 36,
        height: 36,
        borderRadius: 18,
    },
    swatchPlaceholder: {
        backgroundColor: "#e5e7eb",
    },
    boardRow: {
        gap: 8,
        paddingVertical: 4,
    },
    boardTitle: {
        fontSize: 15,
        fontFamily: "RethinkSans_500Medium",
        color: "#111827",
    },
    emptyText: {
        fontSize: 14,
        color: "#9ca3af",
    },
});
