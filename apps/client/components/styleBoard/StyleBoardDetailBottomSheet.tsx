import { Pressable, Text, View } from "react-native";
import { BottomSheetDragIndicator } from "../ui/bottomsheet";
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import Animated, {
    interpolate,
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";
import { useEffect, useRef, useState } from "react";
import IconButtonWithText from "../common/button/IconButtonWithText";
import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleBoard, useStyleBoardStore } from "@/store/styleBoardStore";
import SecondaryButton from "../common/button/SecondaryButton";
import PrimaryButton from "../common/button/PrimaryButton";
import useRoomType from "@/hooks/styleBoard/useRoomType";
import { useRoomTypes } from "@/hooks/useRoomTypes";
import LabeledCheckBox from "../common/input/LabeledCheckBox";
import { useRouter } from "expo-router";
import ConfirmationModal from "../common/modal/ConfirmationModal";
import useDeleteStyleBoard from "@/hooks/styleBoard/useDeleteStyleBoard";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useFilterStore } from "@/store/filterStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";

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

    const { deleteStyleBoard } = useDeleteStyleBoard();

    useEffect(() => {
        resetCreateVb();
        selectRoomTypes(styleboard.roomTypes.map((rt) => rt.id));
    }, []);

    const handleViewInAR = () => {
        if (currentSelectedRoomType) {
            // Came from home screen — room type already chosen, confirm only
            setSelectedARRoomTypeId(currentSelectedRoomType.id);
            setIsARConfirmOnly(true);
        } else {
            // Came from styles tab — let user pick from the styleboard's room types
            setSelectedARRoomTypeId(
                styleboard.roomTypes.length === 1
                    ? styleboard.roomTypes[0].id
                    : null,
            );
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
                    {isChangeRoomType ? (
                        <>
                            {
                                <>
                                    <View className="flex-row flex-wrap gap-3 mb-5">
                                        <Text className="text-lg font-bold">
                                            Change & Select Room Type
                                        </Text>
                                        {roomTypes?.map((roomType) => (
                                            <LabeledCheckBox
                                                key={roomType.id}
                                                label={roomType.name}
                                                value={roomTypeIds.includes(
                                                    roomType.id,
                                                )}
                                                onValueChange={(
                                                    checked: boolean,
                                                ) => {
                                                    if (checked) {
                                                        selectRoomTypes([
                                                            ...roomTypeIds,
                                                            roomType.id,
                                                        ]);
                                                    } else {
                                                        const newRoomTypeIds =
                                                            roomTypeIds.filter(
                                                                (id) =>
                                                                    id !==
                                                                    roomType.id,
                                                            );
                                                        selectRoomTypes(
                                                            newRoomTypeIds,
                                                        );
                                                    }
                                                }}
                                            />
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
                            <IconButtonWithText
                                text="Edit Board"
                                icon={
                                    <FontAwesome
                                        name="pencil-square-o"
                                        size={24}
                                        color="black"
                                    />
                                }
                                size={32}
                                onPress={() => {
                                    /* sheetRef.current?.close(); */
                                    router.push({
                                        pathname: "/styleBoard",
                                        params: {
                                            isNew: "false",
                                            id: styleboard.id,
                                        }
                                    });
                                }
                                }
                            />
                            {!currentSelectedRoomType && (
                                <IconButtonWithText
                                    text="Change Room Type"
                                    icon={
                                        <FontAwesome
                                            name="pencil-square-o"
                                            size={24}
                                            color="black"
                                        />
                                    }
                                    size={32}
                                    onPress={() => {
                                        setIsChangeRoomType(true);
                                    }}
                                />
                            )}
                            <IconButtonWithText
                                text="View in AR"
                                size={32}
                                icon={
                                    <MaterialCommunityIcons
                                        name="augmented-reality"
                                        size={24}
                                        color="black"
                                    />
                                }
                                onPress={handleViewInAR}
                            />
                            <IconButtonWithText
                                text="Delete"
                                icon={
                                    <FontAwesome
                                        name="trash-o"
                                        size={24}
                                        color="black"
                                    />
                                }
                                size={32}
                                onPress={() => {
                                    setConfirmAction("delete");
                                    setShowConfirmationModal(true);
                                }}
                                isArrow={false}
                            />
                        </>
                    )}
                </View>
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
                confirmIcon={
                    confirmAction === "delete" ? (
                        <FontAwesome name="trash-o" size={20} color="black" />
                    ) : confirmAction === "viewInAR" ? (
                        <MaterialCommunityIcons
                            name="augmented-reality"
                            size={20}
                            color="black"
                        />
                    ) : (
                        <FontAwesome name="check" size={20} color="black" />
                    )
                }
                confirmLabel={
                    confirmAction === "delete"
                        ? "Delete"
                        : confirmAction === "viewInAR"
                            ? "Continue to AR"
                            : "Save"
                }
                onConfirm={() => {
                    if (confirmAction === "delete") {
                        deleteStyleBoard({ vbId: styleboard.id });
                        router.back();
                    }

                    if (confirmAction === "saveRoomType") {
                        updateRoomType({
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
                                updateRoomType({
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
                        router.push("/ar");
                    }
                }}
            >
                {confirmAction === "viewInAR" && !isARConfirmOnly && (
                    <View className="flex-row flex-wrap gap-3 mt-3">
                        {arRoomTypeOptions.map((rt) => (
                            <LabeledCheckBox
                                key={rt.id}
                                label={rt.name}
                                value={selectedARRoomTypeId === rt.id}
                                onValueChange={() =>
                                    setSelectedARRoomTypeId(rt.id)
                                }
                            />
                        ))}
                    </View>
                )}
                {confirmAction === "viewInAR" &&
                    isARConfirmOnly &&
                    confirmOnlyRoomTypeName && (
                        <View className="flex-row mt-3">
                            <View className="py-3 px-5 border rounded-full justify-center items-center bg-black">
                                <Text className="text-white">
                                    {confirmOnlyRoomTypeName}
                                </Text>
                            </View>
                        </View>
                    )}
            </ConfirmationModal>
        </>
    );
};

export default StyleBoardDetailBottomSheet;
