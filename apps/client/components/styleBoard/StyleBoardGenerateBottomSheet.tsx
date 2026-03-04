import { Pressable, ScrollView, Text, View } from 'react-native';
import { BottomSheetDragIndicator } from '../ui/bottomsheet';
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { forwardRef, useEffect, useRef, useState } from 'react';
import IconButtonWithText from '../common/button/IconButtonWithText';
import { FontAwesome, Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { StyleBoard, useStyleBoardStore } from '@/store/styleBoardStore';
import { AnalysisType } from '../../../server/src/features/visionboard/vbValidation';
import useRegenerateStyleBoard, { RegenerateResult } from '@/hooks/styleBoard/useGenerateStyleBoard';
import useStyleBoardCapture from '@/hooks/styleBoard/useStyleBoardCapture';
import { Spinner } from '../ui/spinner';

type StyleBoardGenerateBottomSheetProps = {
    editorRef: React.RefObject<View | null>;
};

const StyleBoardGenerateBottomSheet = ({ editorRef }: StyleBoardGenerateBottomSheetProps) => {

    const { captureStyleBoard } = useStyleBoardCapture();
    const { draftStyleBoards, currentStyleBoardIndex, addDraftStyleBoard } = useStyleBoardStore();
    const currentDraft =
        draftStyleBoards && currentStyleBoardIndex >= 0
            ? draftStyleBoards[currentStyleBoardIndex]
            : null;

    const generateSheetRef = useRef<GorhomBottomSheet>(null);
    const [showConfirmationModal, setShowConfirmationModal] = useState(false);
    const { isGenerateBottomSheetOpen, closeGenerateBottomSheet } = useStyleBoardStore();

    const animatedIndex = useSharedValue(0);
    const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
    const overlayStyle = useAnimatedStyle(() => {
        const opacity = interpolate(animatedIndex.value, [-1, 0], [0, 0.5]);
        return { opacity };
    });

    const {
        mutateAsync: regenerateStyleBoard,
        isPending: regeneratePending,
        isError: regenerateError
    } = useRegenerateStyleBoard();

    const handleRegenerateStyleBoard = async (type: AnalysisType) => {
        try {
            const tmpUri = await captureStyleBoard(editorRef, false);

            if (!currentDraft) {
                console.error("No current draft style board found");
                return;
            };
            if (!tmpUri) {
                console.error("No captured screenshot found");
                return;
            }
            const result = await regenerateStyleBoard({
                id: currentDraft.id,
                type,
                screenshotUri: tmpUri,
            });

            let updatedColor = null;
            if ((type === "colors" || type === "all") && result.colors) {
                updatedColor = result.colors.map((color) => ({
                    id: `tmp-${Math.random()}`,
                    dominant: color.dominant == "true",
                    hexCode: color.hexCode,
                }));
            }
            let updatedKeywords = null;
            if ((type === "keywords" || type === "all") && result.keywords) {
                updatedKeywords = result.keywords.map((keyword, index) => ({
                    id: `tmp-${Math.random()}`,
                    vbId: currentDraft.id,
                    keyword: keyword,
                    fontSize: 16,
                    rotation: currentDraft.keywords[index]?.rotation || 0,
                    x: currentDraft.keywords[index]?.x || 0,
                    y: currentDraft.keywords[index]?.y || 0,
                    zIndex: index,
                }));
            }
            const updatedDraft = {
                ...currentDraft,
                title: type === "title" ? result.title || currentDraft.title : currentDraft.title,
                colors: updatedColor || currentDraft.colors,
                keywords: updatedKeywords || currentDraft.keywords,
            };
            await addDraftStyleBoard(updatedDraft, false);
        } catch (error) {
            console.error("Error regenerating style board:", error);
        }
    }

    return (
        <>
            {
                regeneratePending && (
                    <View className="absolute inset-0 z-50 flex-col items-center justify-center gap-4 bg-black/50">
                        <Spinner size="large" color="white" />
                        <Text className="text-white text-lg">Generating...</Text>
                    </View>
                )
            }
            {/* Overlay */}
            {isGenerateBottomSheetOpen && (<AnimatedPressable
                pointerEvents="auto"
                style={[
                    { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'black' },
                    overlayStyle,
                ]}
                onPress={() => {
                    generateSheetRef.current?.close();
                }}
            />)}

            <GorhomBottomSheet
                ref={generateSheetRef}
                animatedIndex={animatedIndex}
                snapPoints={["40%"]}
                index={isGenerateBottomSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={false}
                enablePanDownToClose={true}
                backgroundStyle={{
                    borderTopLeftRadius: 30,
                    borderTopRightRadius: 30,
                }}
                onClose={() => {
                    closeGenerateBottomSheet();
                }}
            >

                <View className="p-10 flex-col justify-between gap-3">
                    <IconButtonWithText
                        text="Suggest Style Board Name"
                        textSize='base'
                        icon={<MaterialIcons name="title" size={24} color="black" />}
                        isArrow={false}
                        size={32}
                        onPress={() => { handleRegenerateStyleBoard("title") }} />
                    <IconButtonWithText
                        text="Extract Colors from Photos"
                        textSize='base'
                        icon={<Ionicons name="color-palette-outline" size={24} color="black" />}
                        isArrow={false}
                        size={32}
                        onPress={() => { handleRegenerateStyleBoard("colors") }} />
                    <IconButtonWithText
                        text="Suggest Style Keywords"
                        textSize='base'
                        size={32}
                        icon={<Ionicons name="text" size={24} color="black" />}
                        isArrow={false}
                        onPress={() => { handleRegenerateStyleBoard("keywords") }} />
                    <IconButtonWithText
                        text="Generate All"
                        textSize='base'
                        icon={<MaterialIcons name="published-with-changes" size={24} color="black" />}
                        size={32}
                        isArrow={false}
                        onPress={() => { handleRegenerateStyleBoard("all") }} />
                </View>
            </GorhomBottomSheet >

            {/* <ConfirmationModal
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
            /> */}
        </>
    );
};

export default StyleBoardGenerateBottomSheet;