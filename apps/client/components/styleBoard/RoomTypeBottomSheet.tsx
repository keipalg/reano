import { Pressable, Text, View } from "react-native";
import { BottomSheetDragIndicator } from "../ui/bottomsheet";
import GorhomBottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import { useEffect, useRef, useState } from "react";
import { draftVb } from "@/store/styleBoardStore";
import PrimaryButton from "../common/button/PrimaryButton";

import { useRouter } from "expo-router";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useRoomTypes } from "@/hooks/useRoomTypes";
import { useFilterStore } from "@/store/filterStore";

type RoomTypeBottomSheetProps = {
    isSheetOpen: boolean;
    setIsSheetOpen: (isOpen: boolean) => void;
    currentDraft: draftVb;
    onPress?: () => void;
}
const RoomTypeBottomSheet = ({
    isSheetOpen,
    setIsSheetOpen,
    currentDraft,
    onPress
}: RoomTypeBottomSheetProps) => {
    const router = useRouter();
    const sheetRef = useRef<GorhomBottomSheet>(null);

    const animatedIndex = useSharedValue(0);
    const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

    const overlayOpacity = useSharedValue(isSheetOpen ? 0.5 : 0);
    const overlayStyle = useAnimatedStyle(() => ({
        opacity: overlayOpacity.value,
    }));
    useEffect(() => {
        overlayOpacity.value = withTiming(isSheetOpen ? 0.5 : 0, { duration: 250 });
    }, [isSheetOpen]);

    const { setSelectedRoomType } = useRoomTypeStore();
    const setFilters = useFilterStore((state) => state.setFilters);
    const { roomTypes: fullRoomTypes } = useRoomTypes();
    const [roomTypeForAR, setRoomTypeForAR] = useState<string | null>(null);

    return (
        <>
            {/* Overlay */}
            <AnimatedPressable
                pointerEvents="auto"
                style={[
                    {
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: 0,
                        right: 0,
                        backgroundColor: "black",
                    },
                    overlayStyle,
                ]}
                onPress={() => {
                    setIsSheetOpen(false);
                    sheetRef.current?.close();
                }}
            />

            <GorhomBottomSheet
                ref={sheetRef}
                animatedIndex={animatedIndex}
                index={isSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={true}
                enablePanDownToClose={false}
                backgroundStyle={{
                    borderTopLeftRadius: 30,
                    borderTopRightRadius: 30,
                    shadowColor: "#000",
                    shadowOffset: {
                        width: 0,
                        height: -4,
                    },
                    shadowOpacity: 0.25,
                    shadowRadius: 10,

                    elevation: 10,
                }}
            >
                <BottomSheetView className="p-6 flex-col gap-3">
                    <Text className="text-center text-reano-h2 mb-4">
                        Select Room Type
                    </Text>
                    <Text className="font-reano-semibold mb-1">Choose the room you'd like to design in AR.</Text>
                    <View className="flex-col gap-2">
                        {Array.from({ length: Math.ceil(currentDraft.roomTypes.length / 3) }, (_, i) =>
                            currentDraft.roomTypes.slice(i * 3, i * 3 + 3)
                        ).map((row, rowIndex) => (
                            <View key={rowIndex} className="flex-row gap-[4px]">
                                {row.map((rt) => {
                                    const isSelected = roomTypeForAR === rt.id;
                                    return (
                                        <Pressable
                                            key={rt.id}
                                            onPress={() => setRoomTypeForAR(isSelected ? null : rt.id)}
                                            className={`flex-1 h-[36px] px-4 rounded-full border-2 items-center justify-center ${isSelected ? 'bg-reano-main-100 border-reano-main-100' : 'bg-white border-neutral-900'}`}
                                        >
                                            <Text className={`text-[12px] text-center font-reano-medium ${isSelected ? 'text-white' : 'text-neutral-900'}`}>
                                                {rt.name}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        ))}
                        <PrimaryButton
                            className="w-full my-4"
                            disabled={!roomTypeForAR}
                            onPress={async () => {
                                const fullRoomType = fullRoomTypes.find((rt) => rt.id === roomTypeForAR);
                                if (fullRoomType) {
                                    const categoryIds = fullRoomType.roomFurniture
                                        .map((rf) => rf.furnitureCategory?.id)
                                        .filter((id): id is string => Boolean(id));
                                    setSelectedRoomType({ id: fullRoomType.id, name: fullRoomType.name, categoryIds });
                                    setFilters({ categoryIds });
                                }
                                await onPress?.();
                                router.push(`/ar?vbId=${currentDraft.id}&roomType=${roomTypeForAR}`);
                            }}
                        >
                            Move to AR
                        </PrimaryButton>
                    </View>
                </BottomSheetView>
            </GorhomBottomSheet>
        </>
    );
};

export default RoomTypeBottomSheet;
