import { useEffect, useRef, useState } from "react";
import { View, Alert, Pressable, Text, TextInput, Modal } from "react-native";
import {
    Modal as UIModal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from "@/components/ui/modal";
import { Heading } from "@/components/ui/heading";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import SecondaryButton from "@/components/common/button/SecondaryButton";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import DraggableImage from "@/components/styleBoard/DraggableImage";
import {
    AntDesign,
    Feather,
    Ionicons,
    MaterialIcons,
} from "@expo/vector-icons";
import useCreateStyleBoard from "@/hooks/styleBoard/useCreateStyleBoard";
import {
    Color,
    draftVb,
    Keyword,
    localImage,
    useStyleBoardStore,
} from "@/store/styleBoardStore";
import { useSearchParams } from "expo-router/build/hooks";
import pickImageHandler from "@/components/styleBoard/pickImageHandler";
import { router, Stack } from "expo-router";
import DraggableText from "@/components/styleBoard/DraggableText";
import useFetchStyleBoardById from "@/hooks/styleBoard/useFetchStyleBoardById";
import StyleBoardGenerateBottomSheet from "@/components/styleBoard/StyleBoardGenerateBottomSheet";
import ConfirmationModal, {
    ConfirmationModalProps,
} from "@/components/common/modal/ConfirmationModal";
import useStyleBoardCapture from "@/hooks/styleBoard/useStyleBoardCapture";
import ColorPickerModal from "@/components/common/colorpicker/ColorPickerModal";
import ColorSwatch from "@/components/styleBoard/ColorSwatch";
import useUpdateStyleBoard from "@/hooks/styleBoard/useUpdateStyleBoard";
import { useSpotlightTarget } from "@/hooks/useSpotlightTarget";
import InfoIcon from "@/components/common/InfoIcon";
import { SafeAreaView } from "react-native-safe-area-context";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import ActionIconButtonFilled from "@/components/common/button/ActionIconButtonFilled";
import IconButton from "@/components/common/button/IconButton";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import SkiaProgressOverlay from "@/components/common/SkiaProgressOverlay";
import usePresetStyleBoard from "@/hooks/styleBoard/usePresetStyleBoard";
import {
    PresetStyleBoard,
    STYLEBOARD_TEMPLATE,
} from "@/constants/styleboardTemplate";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";
import { useFilterStore } from "@/store/filterStore";
import useRoomType from "@/hooks/styleBoard/useRoomType";
import { useRoomTypes } from "@/hooks/useRoomTypes";
import RoomTypeBottomSheet from "@/components/styleBoard/RoomTypeBottomSheet";
import { useToastStore } from "@/store/toastStore";

type ConfirmAction = "download" | "saveBoardChanges" | "moveToAR";
type ConfirmActionConfig = {
    [key in ConfirmAction]: ConfirmationModalProps;
};
const LIMIT_IMAGES = 5;
const LIMIT_KEYWORDS = 3;

const StyleBoardEditorScreen = () => {
    const params = useSearchParams();
    const id = params.get("id");
    const presetId = params.get("presetId");
    const isNew = params.get("isNew") === "true";

    const showToast = useToastStore((s) => s.show);
    const { fetchStyleBoard } = useFetchStyleBoardById();
    const {
        createStyleBoard,
        isPending: isCreatePending,
        isError: isCreateError,
    } = useCreateStyleBoard();
    const {
        updateStyleBoard,
        isPending: isUpdatePending,
        isError: isUpdateError,
    } = useUpdateStyleBoard();
    const { createPresetStyleBoard, isPending: isPresetPending } =
        usePresetStyleBoard();
    const { captureStyleBoard } = useStyleBoardCapture();
    const [forceDisableEditing, setForceDisableEditing] = useState(false);
    const [isBoardReady, setIsBoardReady] = useState(false);
    const [isRoomTypeSheetOpen, setIsRoomTypeSheetOpen] = useState(false);
    const {
        images,
        updateStyleBoardScreenshot,
        resetCreateVb,
        roomTypeIds,
        resetRemoteVbDetail,
        addDraftStyleBoard,
        undo,
        redo,
        isGenerateBottomSheetOpen,
        openGenerateBottomSheet,
        closeGenerateBottomSheet,
        resetDraftStyleBoards,
    } = useStyleBoardStore();
    const draftStyleBoards = useStyleBoardStore(
        (state) => state.draftStyleBoards,
    );
    const currentStyleBoardIndex = useStyleBoardStore(
        (state) => state.currentStyleBoardIndex,
    );
    const { selectedRoomType: currentSelectedRoomType, setSelectedRoomType } =
        useRoomTypeStore();
    const setFilters = useFilterStore((state) => state.setFilters);
    const { roomTypes, updateRoomType } = useRoomType();
    const { roomTypes: fullRoomTypes } = useRoomTypes();
    const setSelectedVisionBoardId = useVisionBoardStore(
        (state) => state.setSelectedVisionBoardId,
    );

    const [selectedARRoomTypeId, setSelectedARRoomTypeId] = useState<
        string | null
    >(null);
    const [initialLoadDone, setInitialLoadDone] = useState(false);
    const [showAddTextModal, setShowAddTextModal] = useState(false);
    const [newTextInput, setNewTextInput] = useState("");
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
        null,
    );
    const confirmActionConfig: ConfirmActionConfig = {
        download: {
            showModal: showConfirmationModal,
            setShowModal: setShowConfirmationModal,
            title: "Download StyleBoard?",
            text: "Download to your device's camera roll.",
            confirmLabel: "Download",
            onConfirm: () => {
                if (!editorRef.current) return;
                captureStyleBoard(editorRef, true, setForceDisableEditing);
                setShowConfirmationModal(false);
                showToast("Style Board saved to device");
            },
            cancelLabel: "Cancel",
            onCancel: () => {
                setShowConfirmationModal(false);
            },
        },
        saveBoardChanges: {
            showModal: showConfirmationModal,
            setShowModal: setShowConfirmationModal,
            title: "Unsaved Changes",
            text: "Save your board before leaving?",
            confirmLabel: "Save & Exit",
            onConfirm: async () => {
                const screenShotFileUri = await captureStyleBoard(
                    editorRef,
                    false,
                    setForceDisableEditing,
                );
                if (!screenShotFileUri || !currentDraft) {
                    Alert.alert("Error", "Failed to capture style board");
                    return;
                }
                updateStyleBoardScreenshot(currentDraft?.id, screenShotFileUri);

                if (presetId) {
                    try {
                        if (!currentDraft) return;
                        const localImages = currentDraft.images.filter(
                            (img): img is localImage => "file" in img,
                        );
                        const preset = STYLEBOARD_TEMPLATE.find(
                            (template) => template.id === currentDraft.id,
                        );
                        if (!preset) throw new Error("Preset not found");
                        const editedPreset: PresetStyleBoard = {
                            id: currentDraft.id ?? presetId ?? "",
                            title: currentDraft.title,
                            screenshot: {
                                uri: screenShotFileUri,
                                name: `${new Date().getTime()}.png`,
                                type: "image/png",
                            },
                            description: currentDraft.description ?? "",
                            colors: currentDraft.colors,
                            images: localImages,
                            keywords: currentDraft.keywords,
                            characters: [],
                        };

                        await createPresetStyleBoard(editedPreset);
                    } catch (error) {
                        console.error(
                            "Error creating preset style board:",
                            error,
                        );
                    }
                } else {
                    await updateStyleBoard(screenShotFileUri);
                }
                resetCreateVb();
                resetRemoteVbDetail();
                setShowConfirmationModal(false);
                resetDraftStyleBoards();
                showToast("Style Board saved");
                router.back();
            },
            cancelLabel: "Exit",
            onCancel: async () => {
                setShowConfirmationModal(false);
                resetDraftStyleBoards();
                router.back();
            },
        },
        moveToAR: {
            showModal: showConfirmationModal,
            setShowModal: setShowConfirmationModal,
            title: "Use this style for your Living Room?",
            text: "See furniture recommendations for your Living Room in AR.",
            confirmLabel: "View in AR",
            onConfirm: async () => {
                const vbId = currentDraft?.id;
                const screenShotFileUri = await captureStyleBoard(
                    editorRef,
                    false,
                    setForceDisableEditing,
                );
                if (!screenShotFileUri) {
                    Alert.alert("Error", "Failed to capture style board");
                    return;
                }
                await updateStyleBoard(screenShotFileUri);
                setShowConfirmationModal(false);
                if (vbId) {
                    setSelectedVisionBoardId(vbId);
                    router.push(`/ar?vbId=${vbId}`);
                } else {
                    router.push("/ar");
                }
            },
            cancelLabel: "Change Room",
            onCancel: () => {
                if (currentDraft) {
                    if (currentSelectedRoomType) {
                        // categoryIds already available from the store
                        setFilters({
                            categoryIds: currentSelectedRoomType.categoryIds,
                        });
                        // Auto-save the room type to the StyleBoard if not already associated
                        const alreadyAssociated = currentDraft.roomTypes.some(
                            (rt) => rt.id === currentSelectedRoomType.id,
                        );
                        if (!alreadyAssociated) {
                            updateRoomType({
                                id: currentDraft.id,
                                selectedRoomTypeIds: [
                                    ...currentDraft.roomTypes.map(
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
                    setSelectedVisionBoardId(currentDraft.id);
                    router.push(`/ar?vbId=${currentDraft.id}`);
                } else {
                    Alert.alert("Error", "No style board found");
                }
                setShowConfirmationModal(false);
            },
        },
    };

    const currentDraft =
        draftStyleBoards && currentStyleBoardIndex >= 0
            ? draftStyleBoards[currentStyleBoardIndex]
            : null;

    useEffect(() => {
        if (currentDraft) {
            setLoadedCount(0);
        }
    }, [currentDraft?.id]);

    const updateDraftTitle = useStyleBoardStore(
        (state) => state.updateDraftTitle,
    );
    const [localTitle, setLocalTitle] = useState(currentDraft?.title ?? "");
    useEffect(() => {
        if (currentDraft?.title !== undefined) {
            setLocalTitle(currentDraft.title);
        }
    }, [currentDraft?.title]);

    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const [showColorPickerModal, setShowColorPickerModal] = useState(false);
    const [pickedColor, setPickedColor] = useState<Color | null>(null);
    const [showSubMenu, setShowSubMenu] = useState(false);
    const [loadedCount, setLoadedCount] = useState(0);

    const editorRef = useRef<View>(null);

    const hasCreatedRef = useRef(false);
    useEffect(() => {
        if (
            isNew &&
            containerSize.width > 0 &&
            loadedCount === images.length &&
            !hasCreatedRef.current
        ) {
            hasCreatedRef.current = true;
            (async () => {
                const uri = await captureStyleBoard(
                    editorRef,
                    false,
                    setForceDisableEditing,
                );

                if (uri && images.length > 0 && roomTypeIds) {
                    try {
                        const result = await createStyleBoard({
                            images,
                            roomTypeIds,
                            screenshotUri: uri,
                        });
                        addDraftStyleBoard(result, true);
                        resetCreateVb();
                        setIsBoardReady(true);
                        showToast("Board generated");
                    } catch (error) {
                        Alert.alert("Error", "Failed to create style board");
                    }
                }
            })();
        }
    }, [containerSize, loadedCount, images]);

    useEffect(() => {
        if (
            currentDraft &&
            loadedCount === currentDraft.images.length &&
            !initialLoadDone
        ) {
            setInitialLoadDone(true);
        }
    }, [loadedCount, currentDraft]);

    useEffect(() => {
        const initialize = async () => {
            // Check if we already have this styleboard loaded in draft state
            const hasDraftForId =
                draftStyleBoards && currentDraft && currentDraft.id === id;

            if (!isNew && id && !hasDraftForId) {
                try {
                    await fetchStyleBoard({ id });
                    setIsBoardReady(true);
                } catch (error) {
                    Alert.alert("Error", "Failed to fetch style board");
                }
            } else if (hasDraftForId) {
                setIsBoardReady(true);
            }

            if (presetId) {
                try {
                    const preset = STYLEBOARD_TEMPLATE.find(
                        (sb) => sb.id === presetId,
                    );
                    if (!preset) return;
                    const tmpStyleBoard: draftVb = {
                        id: preset.id,
                        title: preset.title,
                        description: preset.description,
                        colors: preset.colors,
                        images: preset.images,
                        keywords: preset.keywords,
                        roomTypes: [],
                    };
                    addDraftStyleBoard(tmpStyleBoard, true);
                    setIsBoardReady(true);
                } catch (error) {
                    Alert.alert("Error", "Failed to create preset style board");
                }
            }
        };

        initialize();
    }, []);

    /**
     * Tool Tip
     */
    const {
        currentStyleBoardTip,
        setCurrentStyleBoardTip,
        resetStyleBoardTip,
        markStyleBoardTipSeen,
        hasSeenStyleBoardTip,
    } = useOnboardingStore();
    const menuTarget = useSpotlightTarget(
        { text: "Add keywords, photos, or save your board" },
        {
            borderRadius: 8,
            tooltipPosition: "above",
            mergeHighlights: true,
            beforeShow: async () => {
                setShowSubMenu(true);
                await new Promise((resolve) => setTimeout(resolve, 100));
            },
            afterHide: () => {
                setShowSubMenu(false);
                setCurrentStyleBoardTip("color");
            },
        },
    );

    const colorTarget = useSpotlightTarget(
        { text: "Edit 3-5 colours to capture your aesthetic" },
        {
            borderRadius: 8,
            tooltipPosition: "above",
            afterHide: () => {
                setCurrentStyleBoardTip("gesture");
            },
        },
    );

    const gestureTarget = useSpotlightTarget(
        { text: "Drag images and keywords to rearrange your board" },
        {
            borderRadius: 8,
            afterHide: () => {
                setCurrentStyleBoardTip("generate");
            },
        },
    );

    const generateTarget = useSpotlightTarget(
        { text: "Want to try again? Regenerate your style with AI" },
        {
            borderRadius: 8,
            tooltipWidth: 240,
            tooltipAlign: "right",
            afterHide: async () => {
                setCurrentStyleBoardTip("bottomSheet");
            },
        },
    );

    const bottomSheetTarget = useSpotlightTarget(
        { text: "Generate style suggestions based on your photos" },
        {
            borderRadius: 32,
            tooltipPosition: "above",
            beforeShow: async () => {
                openGenerateBottomSheet();
                await new Promise((resolve) => setTimeout(resolve, 400));
            },
            afterHide: () => {
                closeGenerateBottomSheet();
                setCurrentStyleBoardTip("ARView");
            },
        },
    );

    const ARViewTarget = useSpotlightTarget(
        { text: "Place furniture from this style in your space using AR" },
        {
            borderRadius: 8,
            tooltipWidth: 260,
            tooltipPosition: "above",
            afterHide: () => {
                markStyleBoardTipSeen();
                resetStyleBoardTip();
            },
        },
    );

    useEffect(() => {
        if (currentStyleBoardTip) {
            switch (currentStyleBoardTip) {
                case "menu":
                    menuTarget.trigger();
                    break;
                case "color":
                    colorTarget.trigger();
                    break;
                case "gesture":
                    gestureTarget.trigger();
                    break;
                case "generate":
                    generateTarget.trigger();
                    break;
                case "bottomSheet":
                    bottomSheetTarget.trigger();
                    break;
                case "ARView":
                    ARViewTarget.trigger();
                    break;
                default:
                    break;
            }
        }
    }, [currentStyleBoardTip]);

    useEffect(() => {
        if (
            !hasSeenStyleBoardTip &&
            initialLoadDone &&
            currentDraft &&
            isBoardReady
        ) {
            setCurrentStyleBoardTip("menu");
        }
    }, [
        initialLoadDone,
        currentDraft,
        isBoardReady,
        currentStyleBoardTip,
        hasSeenStyleBoardTip,
    ]);

    return (
        <>
            {/* Top Bar Disable */}
            <Stack.Screen
                options={{
                    headerShown: false,
                }}
            />
            {currentDraft && (
                <>
                    <View className="flex-1">
                        {/* Confirmation Modal */}
                        <ConfirmationModal
                            {...confirmActionConfig[
                                confirmAction ?? "download"
                            ]}
                        />

                        {/* Custmize Top Bar */}
                        <SafeAreaView
                            edges={["top"]}
                            className="bg-reano-neutral-20 pb-2 gap-4"
                        >
                            {/* Back Button & Tool Tip */}
                            <View className="flex-row items-center justify-between px-8">
                                <ActionIconButtonFilled
                                    name="back"
                                    onPress={() => {
                                        setShowConfirmationModal(true);
                                        setConfirmAction("saveBoardChanges");
                                    }}
                                />
                                <Pressable
                                    hitSlop={8}
                                    onPress={() =>
                                        setCurrentStyleBoardTip("menu")
                                    }
                                >
                                    <InfoIcon />
                                </Pressable>
                            </View>
                            {/* Title & Generate Button */}
                            <View className="flex-row items-center gap-4 px-8">
                                <View className="flex-1">
                                    <TextInput
                                        value={localTitle}
                                        onChangeText={setLocalTitle}
                                        onBlur={() => {
                                            if (
                                                localTitle !==
                                                currentDraft?.title
                                            ) {
                                                updateDraftTitle(localTitle);
                                            }
                                        }}
                                        className={`text-reano-body-primary rounded-xl bg-white px-3 text-center`}
                                        style={{
                                            height: 48,
                                            textAlignVertical: "center",
                                        }}
                                    />
                                </View>
                                <IconButton
                                    ref={generateTarget.ref}
                                    name="generate"
                                    nameActive="generate-active"
                                    text="Generate"
                                    activeClassName="bg-reano-main-30"
                                    iconPadding={3}
                                    labelGap={1}
                                    disable={
                                        draftStyleBoards?.length &&
                                        draftStyleBoards.length <= 1
                                            ? true
                                            : false
                                    }
                                    onPress={() => {
                                        openGenerateBottomSheet();
                                    }}
                                />
                            </View>
                        </SafeAreaView>
                        <View className="flex-1 bg-white relative">
                            {/* Style Board Editor */}
                            <GestureHandlerRootView className="flex-1 px-4 py-2">
                                <View
                                    className="flex-1 items-center p-3"
                                    ref={gestureTarget.ref}
                                >
                                    <View
                                        ref={editorRef}
                                        collapsable={false}
                                        className="flex-1 w-full  bg-white"
                                        onLayout={async (e) => {
                                            const { width, height } =
                                                e.nativeEvent.layout;
                                            setContainerSize({ width, height });
                                        }}
                                    >
                                        {currentDraft &&
                                            currentDraft.images.map(
                                                (img, index) => (
                                                    <DraggableImage
                                                        key={img.id}
                                                        img={img}
                                                        containerWidth={
                                                            containerSize.width
                                                        }
                                                        containerHeight={
                                                            containerSize.height
                                                        }
                                                        imgLength={
                                                            currentDraft.images
                                                                .length
                                                        }
                                                        onLoad={() =>
                                                            setLoadedCount(
                                                                (prev) =>
                                                                    prev + 1,
                                                            )
                                                        }
                                                        forceDisableEditing={
                                                            forceDisableEditing
                                                        }
                                                    />
                                                ),
                                            )}
                                        {currentDraft &&
                                            currentDraft.keywords.map(
                                                (keyword) => (
                                                    <DraggableText
                                                        key={keyword.id}
                                                        keyword={keyword}
                                                        containerWidth={
                                                            containerSize.width
                                                        }
                                                        containerHeight={
                                                            containerSize.height
                                                        }
                                                    />
                                                ),
                                            )}
                                    </View>
                                </View>
                            </GestureHandlerRootView>
                            {/* Color Swatches */}
                            <View className="px-5 py-2">
                                <View
                                    className="flex-row gap-1 justify-center rounded-xl"
                                    ref={colorTarget.ref}
                                >
                                    {currentDraft &&
                                        currentDraft?.colors.length < 5 && (
                                            <Pressable
                                                style={{
                                                    width: 54,
                                                    height: 54,
                                                    borderRadius: 33,
                                                    margin: 2,
                                                    borderColor: "#262626",
                                                    borderWidth: 2,
                                                    borderStyle: "dashed",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                }}
                                                onPress={() => {
                                                    setShowColorPickerModal(
                                                        true,
                                                    );
                                                    setPickedColor(null);
                                                }}
                                            >
                                                <ReanoIcon
                                                    name="plus"
                                                    size={24}
                                                    color="black"
                                                />
                                            </Pressable>
                                        )}
                                    {currentDraft.colors.map((color, index) => (
                                        <ColorSwatch
                                            key={index}
                                            color={color}
                                            isSelected={
                                                showColorPickerModal &&
                                                pickedColor?.id === color.id
                                            }
                                            setShowColorPickerModal={
                                                setShowColorPickerModal
                                            }
                                            setPickedColor={setPickedColor}
                                            onColorChange={(color) => {
                                                if (currentDraft) {
                                                    const updatedColors =
                                                        currentDraft.colors.map(
                                                            (c) =>
                                                                c.id ===
                                                                color.id
                                                                    ? color
                                                                    : c,
                                                        );
                                                    const updatedDraft = {
                                                        ...currentDraft,
                                                        colors: updatedColors,
                                                    };
                                                    addDraftStyleBoard(
                                                        updatedDraft,
                                                        false,
                                                    );
                                                }
                                            }}
                                            onDeleteColor={(color) => {
                                                if (currentDraft) {
                                                    const updatedColors =
                                                        currentDraft.colors.filter(
                                                            (c) =>
                                                                c.id !==
                                                                color.id,
                                                        );
                                                    const updatedDraft = {
                                                        ...currentDraft,
                                                        colors: updatedColors,
                                                    };
                                                    addDraftStyleBoard(
                                                        updatedDraft,
                                                        false,
                                                    );
                                                }
                                            }}
                                        />
                                    ))}
                                </View>
                            </View>
                            {/* Color Picker */}
                            <ColorPickerModal
                                sheetStyle={{ bottom: 180 }}
                                visible={showColorPickerModal}
                                initialColor={
                                    pickedColor
                                        ? pickedColor.hexCode
                                        : "#ffffff"
                                }
                                onConfirm={(hex) => {
                                    if (currentDraft) {
                                        const updatedColors = [
                                            ...currentDraft.colors,
                                        ];
                                        if (updatedColors.length === 0) {
                                            updatedColors.push({
                                                id: `tmp-${Math.random()}`,
                                                dominant: false,
                                                hexCode: hex,
                                            });
                                        } else {
                                            if (pickedColor) {
                                                updatedColors[
                                                    updatedColors.findIndex(
                                                        (c) =>
                                                            c.id ===
                                                            pickedColor?.id,
                                                    )
                                                ] = {
                                                    id:
                                                        pickedColor?.id ??
                                                        `tmp-${Math.random()}`,
                                                    dominant: false,
                                                    hexCode: hex,
                                                };
                                            } else {
                                                updatedColors.unshift({
                                                    id: `tmp-${Math.random()}`,
                                                    dominant: false,
                                                    hexCode: hex,
                                                });
                                            }
                                        }
                                        const updatedDraft = {
                                            ...currentDraft,
                                            colors: updatedColors,
                                        };
                                        addDraftStyleBoard(updatedDraft, false);
                                        setShowColorPickerModal(false);
                                    }
                                }}
                                onDismiss={() => setShowColorPickerModal(false)}
                            />
                            {/* Bottom Menu */}
                            <View className="flex-row gap-5 justify-between items-center pb-6 pt-2 px-10 bg-reano-neutral-20">
                                <View className="w-20 py-2">
                                    <IconButton
                                        ref={ARViewTarget.ref}
                                        name="ar-view"
                                        nameActive="ar-view-active"
                                        text="AR View"
                                        onPress={async () => {
                                            if (currentSelectedRoomType) {
                                                const screenShotFileUri =
                                                    await captureStyleBoard(
                                                        editorRef,
                                                        false,
                                                        setForceDisableEditing,
                                                    );
                                                if (
                                                    !screenShotFileUri ||
                                                    !currentDraft
                                                ) {
                                                    Alert.alert(
                                                        "Error",
                                                        "Failed to capture style board",
                                                    );
                                                    return;
                                                }
                                                await updateStyleBoard(
                                                    screenShotFileUri,
                                                );

                                                router.push(
                                                    `/ar?vbId=${currentDraft?.id}&roomType=${currentSelectedRoomType.id}`,
                                                );
                                                return;
                                            }
                                            setIsRoomTypeSheetOpen(true);
                                        }}
                                    />
                                </View>
                                <View className="flex-col items-center gap-1">
                                    <View className="flex-row border-2 rounded-2xl py-3 px-6 gap-6">
                                        <Pressable onPress={undo}>
                                            {({ pressed }) => (
                                                <ReanoIcon
                                                    name={
                                                        pressed
                                                            ? "undo-active"
                                                            : "undo"
                                                    }
                                                    size={24}
                                                />
                                            )}
                                        </Pressable>
                                        <Pressable onPress={redo}>
                                            {({ pressed }) => (
                                                <ReanoIcon
                                                    name={
                                                        pressed
                                                            ? "revert-active"
                                                            : "revert"
                                                    }
                                                    size={24}
                                                />
                                            )}
                                        </Pressable>
                                    </View>
                                    <View className="flex-row justify-center gap-6">
                                        <Text
                                            style={{
                                                fontSize: 11,
                                                fontFamily:
                                                    "RethinkSans_600SemiBold",
                                                textAlign: "center",
                                            }}
                                        >
                                            Undo
                                        </Text>
                                        <Text
                                            style={{
                                                fontSize: 11,
                                                fontFamily:
                                                    "RethinkSans_600SemiBold",
                                                textAlign: "center",
                                            }}
                                        >
                                            Redo
                                        </Text>
                                    </View>
                                </View>
                                <View
                                    ref={menuTarget.secondaryRef}
                                    className="w-20 py-2"
                                >
                                    <IconButton
                                        name="menu"
                                        nameActive="menu-active"
                                        active={showSubMenu}
                                        activeClassName="bg-reano-main-100"
                                        text="Menu"
                                        onPress={() => setShowSubMenu(true)}
                                    />
                                </View>
                            </View>
                        </View>
                        {/* Sub Menu */}
                        {showSubMenu && (
                            <>
                                <Pressable
                                    className="absolute inset-0 z-40"
                                    onPress={() => setShowSubMenu(false)}
                                />
                                <View
                                    className="absolute right-10 bottom-[113px] bg-white rounded-2xl w-20 py-4 z-50 items-center"
                                    style={{
                                        shadowColor: "#000",
                                        shadowOffset: { width: 0, height: 4 },
                                        shadowOpacity: 0.15,
                                        shadowRadius: 12,
                                        elevation: 8,
                                    }}
                                    ref={menuTarget.ref}
                                >
                                    <View className="flex-col gap-3">
                                        <Pressable
                                            className="items-center"
                                            onPress={() => {
                                                if (
                                                    currentDraft.keywords
                                                        .length >= 3
                                                ) {
                                                    showToast(
                                                        `Maximum ${LIMIT_KEYWORDS} keywords`,
                                                        "warning",
                                                    );
                                                    return;
                                                }
                                                setShowAddTextModal(true);
                                                setShowSubMenu(false);
                                            }}
                                        >
                                            {({ pressed }) => {
                                                const disabled =
                                                    currentDraft.keywords
                                                        .length >=
                                                    LIMIT_KEYWORDS;
                                                const iconColor = disabled
                                                    ? "lightgray"
                                                    : pressed
                                                      ? reanoColors.main[100]
                                                      : "black";
                                                return (
                                                    <>
                                                        <View
                                                            style={{
                                                                borderRadius: 1000,
                                                                borderWidth: 2,
                                                                padding: 12,
                                                                alignItems:
                                                                    "center",
                                                                borderColor:
                                                                    disabled
                                                                        ? "#e5e7eb"
                                                                        : pressed
                                                                          ? reanoColors
                                                                                .main[100]
                                                                          : "black",
                                                                backgroundColor:
                                                                    pressed &&
                                                                    !disabled
                                                                        ? reanoColors
                                                                              .main[0]
                                                                        : "transparent",
                                                                ...(pressed &&
                                                                    !disabled &&
                                                                    reanoShadows.default),
                                                            }}
                                                        >
                                                            <Ionicons
                                                                name="text"
                                                                size={24}
                                                                color={
                                                                    iconColor
                                                                }
                                                            />
                                                        </View>
                                                        <Text
                                                            style={{
                                                                fontSize: 11,
                                                                fontFamily:
                                                                    "RethinkSans_600SemiBold",
                                                                color: disabled
                                                                    ? "#e5e7eb"
                                                                    : pressed
                                                                      ? reanoColors
                                                                            .main[100]
                                                                      : "black",
                                                            }}
                                                        >
                                                            Text
                                                        </Text>
                                                    </>
                                                );
                                            }}
                                        </Pressable>
                                        <Pressable
                                            className="items-center"
                                            onPress={async () => {
                                                if (
                                                    currentDraft.images
                                                        .length >= LIMIT_IMAGES
                                                ) {
                                                    showToast(
                                                        `Maximum ${LIMIT_IMAGES} images`,
                                                        "warning",
                                                    );
                                                    return;
                                                }
                                                try {
                                                    const pickedImages =
                                                        await pickImageHandler(
                                                            LIMIT_IMAGES -
                                                                currentDraft
                                                                    .images
                                                                    .length,
                                                        );
                                                    if (
                                                        !pickedImages ||
                                                        pickedImages.length ===
                                                            0
                                                    )
                                                        return;
                                                    const updatedDraft = {
                                                        ...currentDraft,
                                                        images: [
                                                            ...currentDraft.images,
                                                            ...pickedImages,
                                                        ],
                                                    };
                                                    addDraftStyleBoard(
                                                        updatedDraft,
                                                        false,
                                                    );
                                                } catch (error) {
                                                    Alert.alert(
                                                        "Error",
                                                        "Failed to pick images",
                                                    );
                                                } finally {
                                                    setShowSubMenu(false);
                                                }
                                            }}
                                        >
                                            {({ pressed }) => {
                                                const disabled =
                                                    currentDraft.images
                                                        .length >= LIMIT_IMAGES;
                                                const iconColor = disabled
                                                    ? "lightgray"
                                                    : pressed
                                                      ? reanoColors.main[100]
                                                      : "black";
                                                return (
                                                    <>
                                                        <View
                                                            style={{
                                                                borderRadius: 1000,
                                                                borderWidth: 2,
                                                                padding: 12,
                                                                alignItems:
                                                                    "center",
                                                                borderColor:
                                                                    disabled
                                                                        ? "#e5e7eb"
                                                                        : pressed
                                                                          ? reanoColors
                                                                                .main[100]
                                                                          : "black",
                                                                backgroundColor:
                                                                    pressed &&
                                                                    !disabled
                                                                        ? reanoColors
                                                                              .main[0]
                                                                        : "transparent",
                                                                ...(pressed &&
                                                                    !disabled &&
                                                                    reanoShadows.default),
                                                            }}
                                                        >
                                                            <Feather
                                                                name="image"
                                                                size={24}
                                                                color={
                                                                    iconColor
                                                                }
                                                            />
                                                        </View>
                                                        <Text
                                                            style={{
                                                                fontSize: 11,
                                                                fontFamily:
                                                                    "RethinkSans_600SemiBold",
                                                                color: disabled
                                                                    ? "#e5e7eb"
                                                                    : pressed
                                                                      ? reanoColors
                                                                            .main[100]
                                                                      : "black",
                                                            }}
                                                        >
                                                            Image
                                                        </Text>
                                                    </>
                                                );
                                            }}
                                        </Pressable>
                                        <Pressable
                                            className="items-center"
                                            onPress={() => {
                                                setShowConfirmationModal(true);
                                                setConfirmAction("download");
                                            }}
                                        >
                                            {({ pressed }) => (
                                                <>
                                                    <View
                                                        style={{
                                                            borderRadius: 1000,
                                                            borderWidth: 2,
                                                            padding: 12,
                                                            alignItems:
                                                                "center",
                                                            borderColor: pressed
                                                                ? reanoColors
                                                                      .main[100]
                                                                : "black",
                                                            backgroundColor:
                                                                pressed
                                                                    ? reanoColors
                                                                          .main[0]
                                                                    : "transparent",
                                                            ...(pressed &&
                                                                reanoShadows.default),
                                                        }}
                                                    >
                                                        <MaterialIcons
                                                            name="save-alt"
                                                            size={24}
                                                            color={
                                                                pressed
                                                                    ? reanoColors
                                                                          .main[100]
                                                                    : "black"
                                                            }
                                                        />
                                                    </View>
                                                    <Text
                                                        style={{
                                                            fontSize: 11,
                                                            fontFamily:
                                                                "RethinkSans_600SemiBold",
                                                            color: pressed
                                                                ? reanoColors
                                                                      .main[100]
                                                                : "black",
                                                        }}
                                                    >
                                                        Download
                                                    </Text>
                                                </>
                                            )}
                                        </Pressable>
                                    </View>
                                </View>
                            </>
                        )}

                        {/* Modal for Adding New Text */}
                        <UIModal
                            isOpen={showAddTextModal}
                            onClose={() => setShowAddTextModal(false)}
                            size="lg"
                        >
                            <ModalBackdrop />
                            <ModalContent className="rounded-xl p-7">
                                <ModalHeader>
                                    <Heading className="font-heading text-reano-h2 text-center w-full leading-6 tracking-[0.1px]">
                                        Add Text
                                    </Heading>
                                </ModalHeader>
                                <ModalBody className="pt-2">
                                    <TextInput
                                        autoFocus
                                        className="text-xl border-b border-neutral-300 pb-2"
                                        style={{ minHeight: 40 }}
                                        value={newTextInput}
                                        onChangeText={setNewTextInput}
                                        placeholder="Enter text..."
                                    />
                                </ModalBody>
                                <ModalFooter className="flex-row gap-2 pt-5">
                                    <SecondaryButton
                                        className="flex-1 h-14"
                                        onPress={() =>
                                            setShowAddTextModal(false)
                                        }
                                    >
                                        Cancel
                                    </SecondaryButton>
                                    <PrimaryButton
                                        className="flex-1 h-14"
                                        disabled={newTextInput.trim() === ""}
                                        onPress={() => {
                                            const newKeyword: Keyword = {
                                                id: `tmp-${Math.random()}`,
                                                vbId: currentDraft.id,
                                                keyword: newTextInput,
                                                x: 50,
                                                y: 50,
                                                fontSize: 16,
                                                rotation: 0,
                                                zIndex:
                                                    currentDraft.keywords
                                                        .length + 1,
                                            };
                                            const updatedVB = {
                                                ...currentDraft,
                                                keywords: [
                                                    ...currentDraft.keywords,
                                                    newKeyword,
                                                ],
                                            };
                                            addDraftStyleBoard(updatedVB);
                                            setNewTextInput("");
                                            setShowAddTextModal(false);
                                        }}
                                    >
                                        Add
                                    </PrimaryButton>
                                </ModalFooter>
                            </ModalContent>
                        </UIModal>
                    </View>

                    <StyleBoardGenerateBottomSheet
                        editorRef={editorRef}
                        targetRef={bottomSheetTarget.ref}
                        setForceDisableEditing={setForceDisableEditing}
                    />
                    <RoomTypeBottomSheet
                        isSheetOpen={isRoomTypeSheetOpen}
                        setIsSheetOpen={setIsRoomTypeSheetOpen}
                        currentDraft={currentDraft}
                        onPress={async () => {
                            const screenShotFileUri = await captureStyleBoard(
                                editorRef,
                                false,
                                setForceDisableEditing,
                            );
                            if (!screenShotFileUri || !currentDraft) {
                                Alert.alert(
                                    "Error",
                                    "Failed to capture style board",
                                );
                                return;
                            }
                            await updateStyleBoard(screenShotFileUri);
                        }}
                    />
                </>
            )}

            {/* Overlay For AI Generating */}
            <SkiaProgressOverlay
                key={currentDraft?.id}
                visible={
                    isCreatePending ||
                    isUpdatePending ||
                    isPresetPending ||
                    (!initialLoadDone &&
                        loadedCount !== currentDraft?.images.length)
                }
                label={
                    isCreatePending
                        ? "Generating Style Board..."
                        : isUpdatePending
                          ? "Saving Changes..."
                          : "Loading Images..."
                }
            />
        </>
    );
};

export default StyleBoardEditorScreen;
