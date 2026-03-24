import { Modal, Pressable, Text, View } from 'react-native';
import { BottomSheetDragIndicator } from '../ui/bottomsheet';
import GorhomBottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { forwardRef, useEffect, useRef, useState } from 'react';
import IconButtonWithText from '../common/button/IconButtonWithText';
import { useStyleBoardStore } from '@/store/styleBoardStore';
import { AnalysisType } from '../../../server/src/features/visionboard/vbValidation';
import useRegenerateStyleBoard from '@/hooks/styleBoard/useGenerateStyleBoard';
import useStyleBoardCapture from '@/hooks/styleBoard/useStyleBoardCapture';
import { useOnboardingStore } from '@/store/onboardingStore';
import SkiaProgressOverlay from '../common/SkiaProgressOverlay';
import { ReanoIcon } from '../common/icons/ReanoIcon';
import { useToastStore } from '@/store/toastStore';

type StyleBoardGenerateBottomSheetProps = {
    editorRef: React.RefObject<View | null>;
    targetRef?: React.RefObject<View | null>;
    setForceDisableEditing?: (value: boolean) => void;
};

const StyleBoardGenerateBottomSheet = forwardRef<GorhomBottomSheet, StyleBoardGenerateBottomSheetProps>(
    ({ editorRef, targetRef, setForceDisableEditing }, ref) => {

        const showToast = useToastStore((s) => s.show);
        const { captureStyleBoard } = useStyleBoardCapture();
        const { hasSeenStyleBoardTip, currentStyleBoardTip, setCurrentStyleBoardTip } = useOnboardingStore();
        const { draftStyleBoards, currentStyleBoardIndex, addDraftStyleBoard } = useStyleBoardStore();
        const currentDraft =
            draftStyleBoards && currentStyleBoardIndex >= 0
                ? draftStyleBoards[currentStyleBoardIndex]
                : null;

        const generateSheetRef = useRef<GorhomBottomSheet>(null);
        const [confirmAction, setConfirmAction] = useState(false);
        const [generateType, setGenerateType] = useState<AnalysisType>("title");
        const { isGenerateBottomSheetOpen, closeGenerateBottomSheet } = useStyleBoardStore();
        useEffect(() => {
            if (isGenerateBottomSheetOpen) {
                generateSheetRef.current?.expand();
            } else {
                generateSheetRef.current?.close();
            }
        }, [isGenerateBottomSheetOpen]);

        const animatedIndex = useSharedValue(0);
        const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
        const overlayStyle = useAnimatedStyle(() => {
            const opacity = interpolate(animatedIndex.value, [-1, 0], [0, 0.5]);
            return { opacity };
        });

        const {
            regenerateStyleBoard,
            isPending: regeneratePending,
            isError: regenerateError
        } = useRegenerateStyleBoard();

        const handleRegenerateStyleBoard = async (type: AnalysisType) => {
            try {
                generateSheetRef.current?.close();
                setGenerateType(type);

                const tmpUri = await captureStyleBoard(editorRef, false, setForceDisableEditing);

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
                        fontSize: currentDraft.keywords[index]?.fontSize || 16,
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
                setConfirmAction(true);
                await addDraftStyleBoard(updatedDraft, false);
                showToast(`${generateType == "title" ? "Style Name" : generateType == "colors" ? "Colors" : generateType == "keywords" ? "Keywords" : "Style Board"} Rgenerated`);
            } catch (error) {
                console.error("Error regenerating style board:", error);
            }
        }

        return (
            <>
                {/* Confirmation to regenerate */}
                <Modal
                    transparent
                    animationType="fade"
                    visible={confirmAction}>
                    <View className="absolute right-0 left-0 bottom-8 flex justify-center items-center px-10">
                        <View className='bg-white border-2 rounded-2xl shadow py-5 px-5 flex-col items-center gap-3'>
                            <Text className='text-xl font-heading capitalize'>Regenerate {generateType == "title" ? "Style Name" : generateType}?</Text>
                            <View className='flex-row gap-10 justify-center'>
                                <Pressable
                                    className='flex-col items-center gap-1'
                                    onPress={() => {
                                        setConfirmAction(false);
                                        handleRegenerateStyleBoard(generateType);
                                    }}
                                    style={({ pressed }) => pressed ? { opacity: 1 } : {}}>
                                    {({ pressed }) => (
                                        <>
                                            <ReanoIcon name="restart" size={24} color={pressed ? "#c2622b" : "black"} />
                                            <Text style={[{ fontSize: 16, fontWeight: "500" }, pressed ? { color: "#c2622b" } : {}]}>Retry</Text>
                                        </>
                                    )}
                                </Pressable>
                                <Pressable
                                    className='flex-col items-center gap-1'
                                    onPress={() => {
                                        setConfirmAction(false);
                                        if (currentStyleBoardTip == null && !hasSeenStyleBoardTip) {
                                            console.log("Setting current style board tip to ARView");
                                            setCurrentStyleBoardTip("ARView");
                                        }
                                    }}
                                    style={({ pressed }) => pressed ? { opacity: 1 } : {}}>
                                    {({ pressed }) => (
                                        <>
                                            <ReanoIcon name="check" size={24} color={pressed ? "#c2622b" : "black"} />
                                            <Text style={[{ fontSize: 16, fontWeight: "500" }, pressed ? { color: "#c2622b" } : {}]}>Keep</Text>
                                        </>
                                    )}
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>

                <SkiaProgressOverlay
                    visible={regeneratePending}
                    label={"Regenerating Style Board"} />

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
                    index={isGenerateBottomSheetOpen ? 0 : -1}
                    handleComponent={BottomSheetDragIndicator}
                    enableDynamicSizing={true}
                    enablePanDownToClose={true}
                    backgroundStyle={{
                        borderTopLeftRadius: 30,
                        borderTopRightRadius: 30,
                    }}
                    onClose={() => {
                        closeGenerateBottomSheet();
                    }}
                >

                    <BottomSheetView className='mx-2 rounded-t-2xl'>
                        <View className="p-10 flex-col justify-start gap-3 z-60" ref={targetRef}>
                            <Text className="text-center text-reano-h2 mb-4">Fill Your Board with AI</Text>
                            <IconButtonWithText
                                text="Suggest Style Board Name"
                                textSize='base'
                                icon={<ReanoIcon name="generateStyleName" size={24} color="black" />}
                                isArrow={false}
                                size={32}
                                onPress={() => { handleRegenerateStyleBoard("title"); }} />
                            <IconButtonWithText
                                text="Extract Colors from Photos"
                                textSize='base'
                                icon={<ReanoIcon name="generatePalette" size={24} color="black" />}
                                isArrow={false}
                                size={32}
                                onPress={() => { handleRegenerateStyleBoard("colors"); }} />
                            <IconButtonWithText
                                text="Suggest Style Keywords"
                                textSize='base'
                                size={32}
                                icon={<ReanoIcon name="generateKeywords" size={24} color="black" />}
                                isArrow={false}
                                onPress={() => { handleRegenerateStyleBoard("keywords"); }} />
                            <IconButtonWithText
                                text="Generate All"
                                textSize='base'
                                icon={<ReanoIcon name="generate" size={24} color="black" />}
                                size={32}
                                isArrow={false}
                                onPress={() => { handleRegenerateStyleBoard("all"); }} />
                        </View>
                    </BottomSheetView>
                </GorhomBottomSheet >
            </>
        );
    });

export default StyleBoardGenerateBottomSheet;