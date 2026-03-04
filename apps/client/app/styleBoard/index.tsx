import { use, useEffect, useRef, useState } from "react";
import { View, Alert, Pressable, Text, TextInput, Modal } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import DraggableImage from "@/components/styleBoard/DraggableImage";
import { AntDesign, Entypo, Feather, Ionicons, MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import useCreateStyleBoard from "@/hooks/styleBoard/useCreateStyleBoard";
import { Color, Keyword, localImage, remoteImage, useStyleBoardStore } from "@/store/styleBoardStore";
import { useSearchParams } from "expo-router/build/hooks";
import pickImageHandler from "@/components/styleBoard/pickImageHandler";
import { Spinner } from "@/components/ui/spinner";
import { router, Stack } from "expo-router";
import DraggableText from "@/components/styleBoard/DraggableText";
import useFetchStyleBoardById from "@/hooks/styleBoard/useFetchStyleBoardById";
import StyleBoardGenerateBottomSheet from "@/components/styleBoard/StyleBoardGenerateBottomSheet";
import ConfirmationModal, { ConfirmationModalProps } from "@/components/common/modal/ConfirmationModal";
import useStyleBoardCapture from "@/hooks/styleBoard/useStyleBoardCapture";
import ColorPickerModal from "@/components/common/colorpicker/ColorPickerModal";
import ColorSwatch from "@/components/styleBoard/ColorSwatch";
import useUpdateStyleBoard from "@/hooks/styleBoard/useUpdateStyleBoard";

type ConfirmAction = "download" | "saveBoardChanges";
type ConfirmActionConfig = {
    [key in ConfirmAction]: ConfirmationModalProps;
}
const LIMIT_IMAGES = 3;
const LIMIT_KEYWORDS = 3;

const StyleBoardEditorScreen = () => {
    const params = useSearchParams();
    const id = params.get("id");
    const isNew = params.get("isNew") === "true";
    useFetchStyleBoardById({
        id: id ?? "",
        enabled: !isNew && !!id,
    });
    const { createStyleBoard, isPending: isCreatePending, isError: isCreateError } = useCreateStyleBoard();
    const { updateStyleBoard, isPending: isUpdatePending, isError: isUpdateError } = useUpdateStyleBoard();
    const { captureStyleBoard } = useStyleBoardCapture();
    const { images, setImages, resetCreateVb, roomTypeIds, resetRemoteVbDetail, addDraftStyleBoard, undo, redo, openGenerateBottomSheet } = useStyleBoardStore();
    const draftStyleBoards = useStyleBoardStore((state) => state.draftStyleBoards);
    const currentStyleBoardIndex = useStyleBoardStore(
        (state) => state.currentStyleBoardIndex
    );
    useEffect(() => {
        console.log("Draft Style Boards Updated:", JSON.stringify(draftStyleBoards), "Current Index:", currentStyleBoardIndex);
    }, [draftStyleBoards, currentStyleBoardIndex]);

    const [showAddTextModal, setShowAddTextModal] = useState(false);
    const [newTextInput, setNewTextInput] = useState("");
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
    const confirmActionConfig: ConfirmActionConfig = {
        download: {
            showModal: showConfirmationModal,
            setShowModal: setShowConfirmationModal,
            title: "Download StyleBoard?",
            text: "Download to your device's camera roll.",
            confirmLabel: "Download",
            onConfirm: () => {
                if (!editorRef.current) return;
                captureStyleBoard(editorRef, true);
                setShowConfirmationModal(false);
            },
            cancelLabel: "Cancel",
            onCancel: () => { setShowConfirmationModal(false) },
        },
        saveBoardChanges: {
            showModal: showConfirmationModal,
            setShowModal: setShowConfirmationModal,
            title: "Save Board Changes?",
            text: "Are you sure you want to save all changes?",
            confirmLabel: "Save",
            onConfirm: async () => {
                const screenShotFileUri = await captureStyleBoard(editorRef, false);
                if (!screenShotFileUri) {
                    Alert.alert("Error", "Failed to capture style board");
                    return;
                }
                await updateStyleBoard(screenShotFileUri);
                resetCreateVb();
                resetRemoteVbDetail();
                router.back();
                setShowConfirmationModal(false);
            },
            cancelLabel: "Cancel",
            onCancel: () => {
                setShowConfirmationModal(false);
                router.back();
            },
        },
    };

    const currentDraft =
        draftStyleBoards && currentStyleBoardIndex >= 0
            ? draftStyleBoards[currentStyleBoardIndex]
            : null;
    const updateDraftTitle = useStyleBoardStore((state) => state.updateDraftTitle);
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
                const uri = await captureStyleBoard(editorRef, false);

                if (uri && images && roomTypeIds) {
                    try {
                        const result = await createStyleBoard({
                            images,
                            roomTypeIds,
                            screenshotUri: uri,
                        });
                        addDraftStyleBoard(result, true);
                        resetCreateVb();
                    } catch (error) {
                        Alert.alert("Error", "Failed to create style board");
                    }
                }
            })();
        }
    }, [containerSize, loadedCount]);

    if (currentDraft) {
        return (
            <>
                {/* Confirmation Modal */}
                <ConfirmationModal {...confirmActionConfig[confirmAction ?? "download"]} />

                {/* Top Bar Disable */}
                <Stack.Screen
                    options={{
                        headerShown: false, // hide the default header
                    }}
                />
                {/* Custmize Top Bar */}
                <View className="bg-gray-100 pt-14 pb-3 px-4 flex-row gap-3 items-center justify-between">
                    {/* Left: Back button */}
                    <Pressable
                        onPress={() => {
                            setShowConfirmationModal(true);
                            setConfirmAction("saveBoardChanges");
                        }}
                    >
                        <View className="rounded-full bg-white w-12 h-12 flex items-center justify-center">
                            <Entypo name="chevron-left" size={24} color="black" />
                        </View>
                    </Pressable>

                    {/* Center: Editable Title */}
                    <View className="flex-1">
                        <TextInput
                            value={localTitle}
                            onChangeText={setLocalTitle}
                            onBlur={() => {
                                if (localTitle !== currentDraft?.title) {
                                    updateDraftTitle(localTitle);
                                }
                            }}
                            className={`font-bold text-lg rounded-xl bg-white px-2 pb-3 text-center h-12`}
                            style={{ textAlignVertical: 'center' }} />
                    </View>

                    {/* Right: Generate button */}
                    <Pressable onPress={openGenerateBottomSheet}>
                        <View className="rounded-full bg-white w-12 h-12 flex items-center justify-center">
                            <MaterialCommunityIcons name="creation-outline" size={24} color="black" />
                        </View>
                        <Text className="text-xs">Generate</Text>
                    </Pressable>
                </View>

                {/* Overlay For AI Generating */}
                {
                    (isCreatePending || isUpdatePending) && (
                        <View className="absolute inset-0 bg-black/50 items-center justify-center z-10">
                            <Spinner size="large" color="#fff" />
                        </View>
                    )
                }

                <View className="flex-1 bg-white relative">
                    {/* Style Board Editor */}
                    <GestureHandlerRootView className="flex-1">
                        <View className="flex-1 items-center p-3">
                            {/* <View
                                ref={editorRef}
                                collapsable={false}
                                className="flex-1 w-full  bg-white"
                                onLayout={async (e) => {
                                    const { width, height } = e.nativeEvent.layout;
                                    setContainerSize({ width, height });
                                }}>
                                {
                                    <>
                                        {!remoteVbDetail
                                            ? images.map((img, index) => (
                                                <DraggableImage
                                                    key={img.id}
                                                    img={img}
                                                    containerWidth={containerSize.width}
                                                    containerHeight={containerSize.height}
                                                    imgLength={images.length}
                                                    imgNum={index}
                                                    onLoad={() => setLoadedCount(prev => prev + 1)}
                                                />
                                            ))
                                            : (
                                                <>
                                                    {currentDraft && currentDraft.images.map((img, index) => (
                                                        <DraggableImage
                                                            key={img.id}
                                                            img={img}
                                                            containerWidth={containerSize.width}
                                                            containerHeight={containerSize.height}
                                                            imgLength={currentDraft.images.length}
                                                            onLoad={() => setLoadedCount(prev => prev + 1)}
                                                        />
                                                    ))}
                                                    {currentDraft && currentDraft.keywords.map((keyword) => (
                                                        <DraggableText
                                                            key={keyword.id}
                                                            keyword={keyword}
                                                            containerWidth={containerSize.width}
                                                            containerHeight={containerSize.height}
                                                        />
                                                    ))}
                                                </>
                                            )
                                        }
                                    </>
                                }

                            </View> */}
                            <View
                                ref={editorRef}
                                collapsable={false}
                                className="flex-1 w-full  bg-white"
                                onLayout={async (e) => {
                                    const { width, height } = e.nativeEvent.layout;
                                    setContainerSize({ width, height });
                                }}>
                                {currentDraft && currentDraft.images.map((img, index) => (
                                    <DraggableImage
                                        key={img.id}
                                        img={img}
                                        containerWidth={containerSize.width}
                                        containerHeight={containerSize.height}
                                        imgLength={currentDraft.images.length}
                                        onLoad={() => setLoadedCount(prev => prev + 1)}
                                    />
                                ))}
                                {currentDraft && currentDraft.keywords.map((keyword) => (
                                    <DraggableText
                                        key={keyword.id}
                                        keyword={keyword}
                                        containerWidth={containerSize.width}
                                        containerHeight={containerSize.height}
                                    />
                                ))}
                            </View>
                        </View>
                    </GestureHandlerRootView>

                    {/* Color Swatches */}
                    <View className="flex-row gap-2 justify-center">
                        {
                            currentDraft && currentDraft?.colors.length < 5 && (
                                <Pressable
                                    style={{ width: 50, height: 50, borderRadius: 25, margin: 5, borderColor: 'black', borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
                                    onPress={() => {
                                        setShowColorPickerModal(true);
                                        setPickedColor(null);
                                    }}
                                >
                                    <AntDesign name="plus" size={24} color="black" />
                                </Pressable>
                            )
                        }
                        {
                            currentDraft.colors.map((color, index) => (
                                <ColorSwatch
                                    key={index}
                                    color={color}
                                    setShowColorPickerModal={setShowColorPickerModal}
                                    setPickedColor={setPickedColor}
                                    onColorChange={(color) => {
                                        if (currentDraft) {
                                            const updatedColors = currentDraft.colors.map(c => c.id === color.id ? color : c);
                                            const updatedDraft = { ...currentDraft, colors: updatedColors };
                                            addDraftStyleBoard(updatedDraft, false);
                                        }
                                    }}
                                    onDeleteColor={(color) => {
                                        if (currentDraft) {
                                            const updatedColors = currentDraft.colors.filter(c => c.id !== color.id);
                                            const updatedDraft = { ...currentDraft, colors: updatedColors };
                                            addDraftStyleBoard(updatedDraft, false);
                                        }
                                    }}
                                />
                            ))
                        }
                    </View>

                    {/* Overlay for Color Picker */}
                    {
                        showColorPickerModal && (
                            <View className="absolute inset-0 bg-black/50 items-center justify-center">
                            </View>
                        )
                    }
                    {/* Color Picker */}
                    <ColorPickerModal
                        sheetStyle={{ bottom: 180 }}
                        visible={showColorPickerModal}
                        initialColor={pickedColor ? pickedColor.hexCode : "#ffffff"}
                        onConfirm={(hex) => {
                            if (currentDraft) {
                                const updatedColors = [...currentDraft.colors];
                                if (updatedColors.length === 0) {
                                    updatedColors.push({ id: `tmp-${Math.random()}`, dominant: false, hexCode: hex });
                                } else {
                                    if (pickedColor) {
                                        updatedColors[updatedColors.findIndex(c => c.id === pickedColor?.id)] = {
                                            id: pickedColor?.id ?? `tmp-${Math.random()}`,
                                            dominant: false,
                                            hexCode: hex
                                        };
                                    } else {
                                        updatedColors.unshift({ id: `tmp-${Math.random()}`, dominant: false, hexCode: hex });
                                    }
                                }
                                const updatedDraft = { ...currentDraft, colors: updatedColors };
                                addDraftStyleBoard(updatedDraft, false);
                                setShowColorPickerModal(false);
                            }
                        }}
                        onDismiss={() => setShowColorPickerModal(false)}
                    />


                    {/* Bottom Menu */}
                    <View className="flex-row gap-5 justify-between items-center pb-6 pt-5 px-10 bg-gray-100">
                        <Pressable
                            className="items-center gap-1"
                            onPress={() => { router.push("/ar") }}>
                            <View className="rounded-full bg-white p-3">
                                <MaterialCommunityIcons name="augmented-reality" size={24} color="black" />
                            </View>
                            <Text className="text-sm">AR View</Text>
                        </Pressable>
                        <View className="flex-row px-2 rounded-lg bg-white">
                            <Pressable className="rounded-full bg-white p-3 flex-col items-center gap-1" onPress={undo}>
                                <AntDesign name="undo" size={24} color="black" />
                                <Text className="text-sm text-center">Undo</Text>
                            </Pressable>
                            <Pressable className="rounded-full bg-white p-3 flex-col items-center gap-1" onPress={redo}>
                                <AntDesign name="redo" size={24} color="black" />
                                <Text className="text-sm text-center">Redo</Text>
                            </Pressable>
                        </View>
                        <Pressable className="items-center gap-1" onPress={() => setShowSubMenu(true)}>
                            <View className="rounded-full bg-white p-3">
                                <Entypo name="dots-three-vertical" size={24} color="black" />
                            </View>
                            <Text className="text-sm">Menu</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Sub Menu */}
                {showSubMenu && (
                    <>
                        {/* Overlay behind submenu */}
                        <Pressable
                            className="absolute inset-0 bg-black/50 z-40"
                            onPress={() => setShowSubMenu(false)}
                        />
                        <View className="absolute right-7 bottom-28 bg-white rounded-2xl px-3 py-5 z-50">
                            <View className="flex-col gap-5">
                                <Pressable
                                    className="items-center"
                                    onPress={() => {
                                        if (currentDraft.keywords.length >= 3) {
                                            Alert.alert("Limit Reached", "You can only add up to 3 text elements.");
                                            return;
                                        }
                                        setShowAddTextModal(true);
                                        setShowSubMenu(false);
                                    }}>
                                    <View className="rounded-full border p-3 flex-col items-center">
                                        <Ionicons name="text" size={24} color="black" />
                                    </View>
                                    <Text className="text-sm">Text</Text>
                                </Pressable>
                                <Pressable
                                    className="items-center"
                                    onPress={async () => {
                                        if (currentDraft.images.length >= LIMIT_IMAGES) {
                                            Alert.alert("Limit Reached", "You can only add up to 3 images.");
                                            return;
                                        }

                                        try {
                                            const pickedImages = await pickImageHandler(
                                                LIMIT_IMAGES - currentDraft.images.length
                                            );
                                            if (!pickedImages || pickedImages.length === 0) return;

                                            const updatedDraft = {
                                                ...currentDraft,
                                                images: [...currentDraft.images, ...pickedImages],
                                            };

                                            addDraftStyleBoard(updatedDraft, false);

                                        } catch (error) {
                                            Alert.alert("Error", "Failed to pick images");
                                        } finally {
                                            setShowSubMenu(false);
                                        }
                                    }}>
                                    <View className="rounded-full border p-3 flex-col items-center">
                                        <Feather name="image" size={24} color="black" />
                                    </View>
                                    <Text className="text-sm">Image</Text>
                                </Pressable>
                                <Pressable
                                    className="items-center"
                                    onPress={() => {
                                        setShowConfirmationModal(true);
                                        setConfirmAction("download");
                                    }}>
                                    <View className="rounded-full border p-3 flex-col items-center">
                                        <MaterialIcons name="save-alt" size={24} color="black" />
                                    </View>
                                    <Text className="text-sm">Download</Text>
                                </Pressable>
                            </View>
                        </View>
                    </>
                )}
                <StyleBoardGenerateBottomSheet editorRef={editorRef} />

                {/* Modal for Adding New Text */}
                <Modal
                    transparent
                    animationType="fade"
                    visible={showAddTextModal}
                    onRequestClose={() => setShowAddTextModal(false)}
                >
                    <Pressable
                        className="flex-1 bg-black/50 justify-center items-center"
                        onPress={() => setShowAddTextModal(false)}>
                        <View className="bg-white p-5 rounded-xl flex-col gap-3">
                            <TextInput
                                autoFocus
                                className="text-xl"
                                value={newTextInput}
                                onChangeText={setNewTextInput}
                            />
                            <View className="flex-row gap-2 items-center">
                                <Pressable
                                    className="w-20 border rounded-lg p-2">
                                    <Text className="text-center" onPress={() => setShowAddTextModal(false)}>Cancel</Text>
                                </Pressable>
                                <Pressable
                                    disabled={newTextInput.trim() === ""}
                                    className="w-20 bg-black rounded-lg p-2"
                                    onPress={() => {
                                        const newKeyword: Keyword = {
                                            id: `tmp-${Math.random()}`,
                                            vbId: currentDraft.id,
                                            keyword: newTextInput,
                                            x: 50,
                                            y: 50,
                                            fontSize: 16,
                                            rotation: 0,
                                            zIndex: currentDraft.keywords.length + 1,
                                        };
                                        const updatedVB = {
                                            ...currentDraft,
                                            keywords: [...currentDraft.keywords, newKeyword],
                                        };
                                        addDraftStyleBoard(updatedVB);
                                        setNewTextInput("");
                                        setShowAddTextModal(false);
                                    }}
                                >
                                    <Text className="text-white font-bold text-center">Add</Text>
                                </Pressable>
                            </View>
                        </View>
                    </Pressable>
                </Modal>

                <ConfirmationModal {...confirmActionConfig[confirmAction ?? "download"]} />
            </>
        );
    } else {
        return (
            <View className="flex-1 items-center justify-center">
                <Text>Loading...</Text>
            </View>
        );
    }
}

export default StyleBoardEditorScreen;