import GorhomBottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { forwardRef } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import { useVbColorPalettes } from "@/hooks/recolouring/useVbColorPalettes";
import { useRecolouringStore } from "@/store/recolouringStore";

const PLACEHOLDER_COUNT = 5;

function DragHandle() {
    return (
        <View className="bg-white pt-s12 pb-s4 rounded-tl-[28px] rounded-tr-[28px]">
            <View className="w-14 h-1 bg-reano-neutral-100 rounded-xl self-center" />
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
            backgroundStyle={{
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
            }}
        >
            {/* contentContainerStyle is a special ScrollView prop — not a plain View */}
            <BottomSheetScrollView
                contentContainerStyle={{
                    paddingHorizontal: 32,
                    paddingBottom: 32,
                    gap: 12,
                }}
            >
                {/* Recently Added — hidden when empty */}
                {manualColors.length > 0 && (
                    <>
                        <Text className="text-reano-body-secondary-medium font-reano-medium text-reano-neutral-100 mt-s8 tracking-wide">
                            Recently Added
                        </Text>
                        <TouchableOpacity
                            className="flex-row gap-[10px] flex-wrap"
                            onPress={() => handleSelectPalette(manualColors)}
                        >
                            {manualColors.map((hex) => (
                                <View
                                    key={hex}
                                    className="w-[55px] h-[55px] rounded-full"
                                    style={{ backgroundColor: hex }}
                                />
                            ))}
                        </TouchableOpacity>
                    </>
                )}

                {/* Suggested Colors */}
                <Text className="text-reano-body-secondary-medium font-reano-medium text-reano-neutral-100 mt-8 tracking-wide">
                    Suggested Colors
                </Text>
                {!suggestedColors || suggestedColors.length === 0 ? (
                    <View className="flex-row gap-[10px] flex-wrap">
                        {Array.from({ length: PLACEHOLDER_COUNT }).map(
                            (_, i) => (
                                <View
                                    key={i}
                                    className="w-[55px] h-[55px] rounded-full"
                                />
                            ),
                        )}
                    </View>
                ) : (
                    <TouchableOpacity
                        className="flex-row gap-[10px] flex-wrap"
                        onPress={() => handleSelectPalette(suggestedColors)}
                    >
                        {suggestedColors.map((hex) => (
                            <View
                                key={hex}
                                className="w-[55px] h-[55px] rounded-full"
                                style={{ backgroundColor: hex }}
                            />
                        ))}
                    </TouchableOpacity>
                )}

                {/* Style Board Palettes */}
                <Text className="text-reano-h2 font-heading text-reano-neutral-100">
                    Style Board Palettes
                </Text>
                {isLoading ? (
                    <Text className="text-sm text-gray-400">Loading...</Text>
                ) : !boards || boards.length === 0 ? (
                    <Text className="text-sm text-gray-400">
                        No style boards with colors yet.
                    </Text>
                ) : (
                    boards.map((board) => (
                        <TouchableOpacity
                            key={board.id}
                            className="gap-s8 py-s4"
                            onPress={() => handleSelectPalette(board.colors)}
                        >
                            <Text className="text-reano-body-secondary-medium font-reano-medium text-reano-neutral-100 mt-s8 tracking-wide">
                                {board.title}
                            </Text>
                            <View className="flex-row gap-[10px] flex-wrap">
                                {board.colors.map((hex) => (
                                    <View
                                        key={hex}
                                        className="w-[55px] h-[55px] rounded-full"
                                        style={{ backgroundColor: hex }}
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
