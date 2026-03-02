import { Pressable, ScrollView, Text, View } from 'react-native';
import { BottomSheetDragIndicator } from '../ui/bottomsheet';
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useEffect, useRef, useState } from 'react';
import IconButtonWithText from '../common/button/IconButtonWithText';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleBoard, useStyleBoardStore } from '@/store/styleBoardStore';
import SecondaryButton from '../common/button/SecondaryButton';
import PrimaryButton from '../common/button/PrimaryButton';
import useRoomType from '@/hooks/styleBoard/useRoomType';
import LabeledCheckBox from '../common/input/LabeledCheckBox';
import { useRouter } from 'expo-router';
import ConfirmationModal from '../common/modal/ConfirmationModal';
import useDeleteStyleBoard from '@/hooks/styleBoard/useDeleteStyleBoard';
import { useVisionBoardStore } from '@/store/visionBoardStore';

const StyleBoardDetailBottomSheet = ({ styleboard }: { styleboard: StyleBoard }) => {
    const router = useRouter();
    const sheetRef = useRef<GorhomBottomSheet>(null);
    const [isChangeRoomType, setIsChangeRoomType] = useState(false);
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<"delete" | "saveRoomType" | null>(null);

    const animatedIndex = useSharedValue(0);
    const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
    const overlayStyle = useAnimatedStyle(() => {
        const opacity = interpolate(animatedIndex.value, [0, 1], [0, 0.5]);
        return { opacity };
    });

    const { roomTypeIds, selectRoomTypes, resetCreateVb } = useStyleBoardStore();
    const { roomTypes, isLoading, error, updateRoomType } = useRoomType();

    const { deleteStyleBoard, isPending, isError } = useDeleteStyleBoard();
    const setSelectedVisionBoardId = useVisionBoardStore(
        (state) => state.setSelectedVisionBoardId,
    );

    useEffect(() => {
        resetCreateVb();
        selectRoomTypes(styleboard.roomTypes.map(rt => rt.id));
    }, []);

    return (
        <>
            {/* Overlay */}
            <AnimatedPressable
                pointerEvents="auto"
                style={[
                    { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'black' },
                    overlayStyle,
                ]}
                onPress={() => sheetRef.current?.snapToIndex(0)}
            />

            <GorhomBottomSheet
                ref={sheetRef}
                animatedIndex={animatedIndex}
                snapPoints={["15%", "40%"]}
                index={0}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={false}
                enablePanDownToClose={false}
                backgroundStyle={{
                    borderTopLeftRadius: 30,
                    borderTopRightRadius: 30,
                }}
            >

                <View className="p-10 flex-col justify-between gap-3">
                    {
                        isChangeRoomType ? (
                            <>
                                {
                                    <>
                                        <View className="flex-row flex-wrap gap-3 mb-5">
                                            <Text className="text-lg font-bold">Change & Select Room Type</Text>
                                            {
                                                roomTypes?.map((roomType) => (
                                                    <LabeledCheckBox
                                                        key={roomType.id}
                                                        label={roomType.name}
                                                        value={roomTypeIds.includes(roomType.id)}
                                                        onValueChange={(checked: boolean) => {
                                                            if (checked) {
                                                                selectRoomTypes([...roomTypeIds, roomType.id]);
                                                            } else {
                                                                const newRoomTypeIds = roomTypeIds.filter((id) => id !== roomType.id);
                                                                selectRoomTypes(newRoomTypeIds);
                                                            }
                                                        }}
                                                    />
                                                ))
                                            }
                                        </View>
                                        <View className='flex-row gap-3'>
                                            <SecondaryButton
                                                className='flex-1'
                                                onPress={() => setIsChangeRoomType(false)}>
                                                Cancel
                                            </SecondaryButton>
                                            <PrimaryButton
                                                className='flex-1'
                                                onPress={() => {
                                                    setConfirmAction("saveRoomType");
                                                    setShowConfirmationModal(true);
                                                }}>
                                                Save
                                            </PrimaryButton>
                                        </View>
                                    </>
                                }
                            </>
                        ) : (
                            <>
                                <IconButtonWithText
                                    text="Edit Board"
                                    icon={<FontAwesome name="pencil-square-o" size={24} color="black" />}
                                    size={32} onPress={() => console.log("Edit button pressed")} />
                                <IconButtonWithText
                                    text="Change Room Type"
                                    icon={<FontAwesome name="pencil-square-o" size={24} color="black" />}
                                    size={32} onPress={() => {
                                        setIsChangeRoomType(true)
                                    }} />
                                <IconButtonWithText
                                    text="View in AR"
                                    size={32}
                                    icon={<MaterialCommunityIcons name="augmented-reality" size={24} color="black" />}
                                    onPress={() => {
                                        setSelectedVisionBoardId(styleboard.id);
                                        router.push("/ar");
                                    }} />
                                <IconButtonWithText
                                    text="Delete"
                                    icon={<FontAwesome name="trash-o" size={24} color="black" />}
                                    size={32} onPress={() => {
                                        setConfirmAction("delete");
                                        setShowConfirmationModal(true);
                                    }}
                                    isArrow={false} />
                            </>
                        )
                    }
                </View>
            </GorhomBottomSheet >

            <ConfirmationModal
                showModal={showConfirmationModal}
                setShowModal={setShowConfirmationModal}
                title={
                    confirmAction === "delete"
                        ? `Delete ${styleboard.title}?`
                        : "Save Room Type Changes"
                }
                text={
                    confirmAction === "delete"
                        ? "Your photos won't be deleted and will stay in your library."
                        : "Are you sure you want to update the room types?"
                }
                confirmIcon={
                    confirmAction === "delete"
                        ? <FontAwesome name="trash-o" size={20} color="black" />
                        : <FontAwesome name="check" size={20} color="black" />
                }
                confirmLabel={
                    confirmAction === "delete" ? "Delete" : "Save"
                }
                onConfirm={() => {
                    if (confirmAction === "delete") {
                        deleteStyleBoard({ vbId: styleboard.id });
                        router.back()
                        console.log("Style board deleted");
                    }

                    if (confirmAction === "saveRoomType") {
                        updateRoomType({
                            id: styleboard.id,
                            selectedRoomTypeIds: roomTypeIds,
                        });
                        setIsChangeRoomType(false);
                    }
                }}
            />
        </>
    );
};

export default StyleBoardDetailBottomSheet;