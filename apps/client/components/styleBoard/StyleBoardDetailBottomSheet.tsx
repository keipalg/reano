import { Pressable, Text, View } from "react-native";
import { BottomSheetDragIndicator } from "../ui/bottomsheet";
import GorhomBottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import Animated, {
    interpolate,
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";
import { useEffect, useRef, useState } from "react";
import IconButtonWithText from "../common/button/IconButtonWithText";
import { StyleBoard, useStyleBoardStore } from "@/store/styleBoardStore";
import SecondaryButton from "../common/button/SecondaryButton";
import PrimaryButton from "../common/button/PrimaryButton";
import useRoomType from "@/hooks/styleBoard/useRoomType";
import { useRoomTypes } from "@/hooks/useRoomTypes";

import { useRouter } from "expo-router";
import ConfirmationModal from "../common/modal/ConfirmationModal";
import useDeleteStyleBoard from "@/hooks/styleBoard/useDeleteStyleBoard";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useFilterStore } from "@/store/filterStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import { ReanoIcon } from "../common/icons/ReanoIcon";
import { useToastStore } from "@/store/toastStore";
import SkiaProgressOverlay from "../common/SkiaProgressOverlay";

const StyleBoardDetailBottomSheet = ({
    styleboard,
}: {
    styleboard: StyleBoard;
}) => {
    const router = useRouter();
    const sheetRef = useRef<GorhomBottomSheet>(null);
    const [isChangeRoomType, setIsChangeRoomType] = useState(false);
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<
        "delete" | "saveRoomType" | "viewInAR" | null
    >(null);
    const [selectedARRoomTypeId, setSelectedARRoomTypeId] = useState<
        string | null
    >(null);
    const [isARConfirmOnly, setIsARConfirmOnly] = useState(false);

    const animatedIndex = useSharedValue(0);
    const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
    const overlayStyle = useAnimatedStyle(() => {
        const opacity = interpolate(animatedIndex.value, [0, 1], [0, 0.5]);
        return { opacity };
    });

    const { roomTypeIds, selectRoomTypes, resetCreateVb } =
        useStyleBoardStore();
    const showToast = useToastStore((state) => state.show);
    const { roomTypes, updateRoomType } = useRoomType();
    const { roomTypes: fullRoomTypes } = useRoomTypes();

    const currentSelectedRoomType = useRoomTypeStore(
        (state) => state.selectedRoomType,
    );
    const setSelectedRoomType = useRoomTypeStore(
        (state) => state.setSelectedRoomType,
    );
    const setFilters = useFilterStore((state) => state.setFilters);
    const setSelectedVisionBoardId = useVisionBoardStore(
        (state) => state.setSelectedVisionBoardId,
    );

    const { deleteStyleBoard, isPending: isDeletePending, isError: isDeleteError } = useDeleteStyleBoard();

    useEffect(() => {
        resetCreateVb();
        selectRoomTypes(styleboard.roomTypes.map((rt) => rt.id));
    }, []);

    const handleViewInAR = () => {
        if (currentSelectedRoomType) {
            // Came from home screen — room type already chosen, confirm only
            setSelectedARRoomTypeId(currentSelectedRoomType.id);
            setIsARConfirmOnly(true);
        } else if (styleboard.roomTypes.length === 1) {
            // Only one room type — skip picker, go straight to confirm
            setSelectedARRoomTypeId(styleboard.roomTypes[0].id);
            setIsARConfirmOnly(true);
        } else {
            // Multiple room types — let user pick
            setSelectedARRoomTypeId(null);
            setIsARConfirmOnly(false);
        }
        setConfirmAction("viewInAR");
        setShowConfirmationModal(true);
    };

    const arRoomTypeOptions =
        styleboard.roomTypes.length > 0
            ? styleboard.roomTypes
            : (roomTypes ?? []);

    const confirmOnlyRoomTypeName =
        arRoomTypeOptions.find((rt) => rt.id === selectedARRoomTypeId)?.name ??
        currentSelectedRoomType?.name;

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
                onPress={() => sheetRef.current?.snapToIndex(0)}
            />

            <GorhomBottomSheet
                ref={sheetRef}
                animatedIndex={animatedIndex}
                snapPoints={["20%"]}
                index={0}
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
                <BottomSheetView className="p-10 flex-col justify-between gap-2">
                    {isChangeRoomType ? (
                        <>
                            {
                                <>
                                    <View className="flex-col gap-2 mb-5">
                                        <Text className="text-center text-reano-h2 mb-4">
                                            Change & Select Room Type
                                        </Text>
                                        <Text className="font-reano-semibold mb-1">Tag by room or space</Text>
                                        {Array.from({ length: Math.ceil((roomTypes?.length ?? 0) / 3) }, (_, i) =>
                                            roomTypes!.slice(i * 3, i * 3 + 3)
                                        ).map((row, rowIndex) => (
                                            <View key={rowIndex} className="flex-row gap-[4px]">
                                                {row.map((roomType) => {
                                                    const isSelected = roomTypeIds.includes(roomType.id);
                                                    return (
                                                        <Pressable
                                                            key={roomType.id}
                                                            onPress={() => isSelected
                                                                ? selectRoomTypes(roomTypeIds.filter((id) => id !== roomType.id))
                                                                : selectRoomTypes([...roomTypeIds, roomType.id])
                                                            }
                                                            className={`flex-1 h-[36px] px-4 rounded-full border-2 items-center justify-center ${isSelected ? 'bg-reano-main-100 border-reano-main-100' : 'bg-white border-neutral-900'}`}
                                                        >
                                                            <Text className={`text-[12px] text-center font-reano-medium ${isSelected ? 'text-white' : 'text-neutral-900'}`}>
                                                                {roomType.name}
                                                            </Text>
                                                        </Pressable>
                                                    );
                                                })}
                                            </View>
                                        ))}
                                    </View>
                                    <View className="flex-row gap-3">
                                        <SecondaryButton
                                            className="flex-1"
                                            onPress={() =>
                                                setIsChangeRoomType(false)
                                            }
                                        >
                                            Cancel
                                        </SecondaryButton>
                                        <PrimaryButton
                                            className="flex-1"
                                            onPress={() => {
                                                setConfirmAction(
                                                    "saveRoomType",
                                                );
                                                setShowConfirmationModal(true);
                                            }}
                                        >
                                            Save
                                        </PrimaryButton>
                                    </View>
                                </>
                            }
                        </>
                    ) : (
                        <>
                            <Text className="text-center text-reano-h2 mb-4">{!currentSelectedRoomType ? "Board Styles" : "Decor Styles"}</Text>
                            <IconButtonWithText
                                text="Edit Board"
                                className=""
                                icon={
                                    <ReanoIcon name="editBoard" size={24} color="black" />
                                }
                                size={24}
                                onPress={() => {
                                    /* sheetRef.current?.close(); */
                                    router.push({
                                        pathname: "/styleBoard",
                                        params: {
                                            isNew: "false",
                                            id: styleboard.id,
                                        },
                                    });
                                }}
                            />
                            {!currentSelectedRoomType && (
                                <IconButtonWithText
                                    text="Change Room Type"
                                    className=""
                                    icon={
                                        <ReanoIcon name="editDetails" size={24} color="black" />
                                    }
                                    size={24}
                                    onPress={() => {
                                        setIsChangeRoomType(true);
                                    }}
                                />
                            )}
                            <IconButtonWithText
                                text="View in AR"
                                className=""
                                size={24}
                                icon={
                                    <ReanoIcon name="ar-view" size={24} color="black" />
                                }
                                onPress={handleViewInAR}
                            />
                            <IconButtonWithText
                                text="Delete"
                                className=""
                                icon={
                                    <ReanoIcon name="delete" size={24} color="black" />
                                }
                                size={24}
                                onPress={() => {
                                    setConfirmAction("delete");
                                    setShowConfirmationModal(true);
                                }}
                                isArrow={false}
                            />
                        </>
                    )}
                </BottomSheetView>
            </GorhomBottomSheet>

            <ConfirmationModal
                showModal={showConfirmationModal}
                setShowModal={setShowConfirmationModal}
                title={
                    confirmAction === "delete"
                        ? `Delete ${styleboard.title}?`
                        : confirmAction === "viewInAR"
                            ? "View in AR"
                            : "Save Room Type Changes"
                }
                text={
                    confirmAction === "delete"
                        ? "Your photos won't be deleted and will stay in your library."
                        : confirmAction === "viewInAR"
                            ? isARConfirmOnly
                                ? `You're about to design your ${confirmOnlyRoomTypeName}.`
                                : "Choose the room you'd like to design in AR."
                            : "Are you sure you want to update the room types?"
                }
                confirmLabel={
                    confirmAction === "delete"
                        ? "Delete"
                        : confirmAction === "viewInAR"
                            ? "Continue to AR"
                            : "Save"
                }
                onConfirm={async () => {
                    if (confirmAction === "delete") {
                        await deleteStyleBoard({ vbId: styleboard.id });
                        showToast("Style board deleted");
                        router.back();
                    }

                    if (confirmAction === "saveRoomType") {
                        await updateRoomType({
                            id: styleboard.id,
                            selectedRoomTypeIds: roomTypeIds,
                        });
                        setIsChangeRoomType(false);
                    }

                    if (confirmAction === "viewInAR" && selectedARRoomTypeId) {
                        if (isARConfirmOnly && currentSelectedRoomType) {
                            // categoryIds already available from the store
                            setFilters({
                                categoryIds:
                                    currentSelectedRoomType.categoryIds,
                            });
                            // Auto-save the room type to the StyleBoard if not already associated
                            const alreadyAssociated = styleboard.roomTypes.some(
                                (rt) => rt.id === currentSelectedRoomType.id,
                            );
                            if (!alreadyAssociated) {
                                await updateRoomType({
                                    id: styleboard.id,
                                    selectedRoomTypeIds: [
                                        ...styleboard.roomTypes.map(
                                            (rt) => rt.id,
                                        ),
                                        currentSelectedRoomType.id,
                                    ],
                                });
                            }
                        } else {
                            const fullRoomType = fullRoomTypes.find(
                                (rt) => rt.id === selectedARRoomTypeId,
                            );
                            if (fullRoomType) {
                                const categoryIds = fullRoomType.roomFurniture
                                    .map((rf) => rf.furnitureCategory?.id)
                                    .filter((id): id is string => Boolean(id));
                                setSelectedRoomType({
                                    id: fullRoomType.id,
                                    name: fullRoomType.name,
                                    categoryIds,
                                });
                                setFilters({ categoryIds });
                            }
                        }
                        setSelectedVisionBoardId(styleboard.id);
                        router.push(`/ar?vbId=${styleboard.id}&roomType=${selectedARRoomTypeId}`);
                    }
                }}
            >
                {confirmAction === "viewInAR" && !isARConfirmOnly && (
                    <View className="flex-col gap-2 mt-3">
                        {Array.from({ length: Math.ceil(arRoomTypeOptions.length / 3) }, (_, i) =>
                            arRoomTypeOptions.slice(i * 3, i * 3 + 3)
                        ).map((row, rowIndex) => (
                            <View key={rowIndex} className="flex-row gap-[4px]">
                                {row.map((rt) => {
                                    const isSelected = selectedARRoomTypeId === rt.id;
                                    return (
                                        <Pressable
                                            key={rt.id}
                                            onPress={() => setSelectedARRoomTypeId(rt.id)}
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
                    </View>
                )}
                {confirmAction === "viewInAR" &&
                    isARConfirmOnly &&
                    confirmOnlyRoomTypeName && (
                        <View className="flex-row mt-3">
                            <View className="h-[36px] px-4 rounded-full border-2 border-reano-main-100 bg-reano-main-100 items-center justify-center">
                                <Text className="text-[12px] text-white font-reano-medium">
                                    {confirmOnlyRoomTypeName}
                                </Text>
                            </View>
                        </View>
                    )}
            </ConfirmationModal>

            <SkiaProgressOverlay
                visible={
                    isDeletePending
                }
                label={
                    isDeletePending
                        ? "Deleting Style Board..."
                        : ""
                }
            />
        </>
    );
};

export default StyleBoardDetailBottomSheet;
