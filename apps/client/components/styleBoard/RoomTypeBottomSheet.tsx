import { Pressable, Text, View } from "react-native";
import { BottomSheetDragIndicator } from "../ui/bottomsheet";
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import { useEffect, useRef, useState } from "react";
import { draftVb, StyleBoard, useStyleBoardStore } from "@/store/styleBoardStore";
import PrimaryButton from "../common/button/PrimaryButton";
import useRoomType from "@/hooks/styleBoard/useRoomType";
import LabeledCheckBox from "../common/input/LabeledCheckBox";
import { useRouter } from "expo-router";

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

    const { roomTypeIds, selectRoomTypes, resetCreateVb } =
        useStyleBoardStore();
    const { roomTypes } = useRoomType();
    const [roomTypeForAR, setRoomTypeForAR] = useState<string | null>(null);

    useEffect(() => {
        selectRoomTypes(currentDraft.roomTypes.map((rt) => rt.id));
    }, []);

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
                snapPoints={["50%"]}
                index={isSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={false}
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
                <View className="p-6 flex-col gap-3">
                    <Text className="text-2xl font-heading text-center">
                        Select Room Type
                    </Text>
                    <Text className="font-reano-semibold">Tag by room or space</Text>
                    <View className="flex-row flex-wrap gap-3">
                        {
                            roomTypeIds.length > 0
                                ? roomTypeIds?.map((rt, index) => {
                                    return (
                                        <LabeledCheckBox
                                            key={rt}
                                            label={roomTypes?.find((r) => r.id === rt)?.name || ""}
                                            value={roomTypeForAR === rt}
                                            onValueChange={() => setRoomTypeForAR(rt)}
                                        />
                                    );

                                }) : roomTypes?.map((rt) => {
                                    return (
                                        <LabeledCheckBox
                                            key={rt.id}
                                            label={rt.name}
                                            value={roomTypeForAR === rt.id}
                                            onValueChange={() => setRoomTypeForAR(rt.id)}
                                        />
                                    );
                                })
                        }

                        <PrimaryButton
                            className="w-full"
                            disabled={!roomTypeForAR}
                            onPress={async () => {
                                await onPress?.();
                                router.push(`/ar?vbId=${currentDraft.id}&roomType=${roomTypeForAR}`);
                            }}
                        >
                            Move to AR
                        </PrimaryButton>
                    </View>
                </View>
            </GorhomBottomSheet>
        </>
    );
};

export default RoomTypeBottomSheet;
