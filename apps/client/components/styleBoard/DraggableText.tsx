import Entypo from '@expo/vector-icons/Entypo';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { clamp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector, TextInput } from 'react-native-gesture-handler';
import { useEffect, useRef, useState } from 'react';
import { scheduleOnRN } from 'react-native-worklets';
import { Keyword, useStyleBoardStore, type draftVb } from '@/store/styleBoardStore';
import { Modal } from 'react-native';

type AddHistoryParams = {
    newX: number;
    newY: number;
    newFontSize: number;
    newRotation: number;
    newText: string;
    isDelete?: boolean;
};
type DraggableTextProps = {
    keyword: Keyword;
    containerWidth: number;
    containerHeight: number;
};
const DraggableText = ({ keyword, containerWidth, containerHeight }: DraggableTextProps) => {

    const historyTimer = useRef<NodeJS.Timeout | null>(null);
    const scheduleAddHistory = (params: AddHistoryParams) => {
        if (historyTimer.current) {
            clearTimeout(historyTimer.current);
        }
        historyTimer.current = setTimeout(() => {
            addHistory(params);
            historyTimer.current = null;
        }, 50);
    };
    const addHistory = (params: AddHistoryParams) => {
        const { draftStyleBoards, currentStyleBoardIndex, addDraftStyleBoard } = useStyleBoardStore.getState();
        const previousVB = draftStyleBoards && currentStyleBoardIndex >= 0
            ? draftStyleBoards[currentStyleBoardIndex]
            : null;

        if (!previousVB) return;

        if (params.isDelete) {
            const updatedVB: draftVb = {
                ...previousVB,
                keywords: previousVB.keywords.filter(k => k.id !== keyword.id),
            };
            addDraftStyleBoard(updatedVB);
        } else {
            const updatedVB: draftVb = {
                ...previousVB,
                keywords: previousVB.keywords.map(prevKeyword =>
                    prevKeyword.id === keyword.id
                        ? {
                            ...prevKeyword,
                            x: params.newX,
                            y: params.newY,
                            fontSize: params.newFontSize,
                            rotation: params.newRotation,
                            keyword: params.newText,
                        }
                        : prevKeyword
                ),
            };
            addDraftStyleBoard(updatedVB);
        }
    };

    const [editing, setEditing] = useState(false);
    const editingShared = useSharedValue(false);

    console.log("Rendering DraggableText with keyword:", keyword);
    const translateX = useSharedValue(keyword.x);
    const translateY = useSharedValue(keyword.y);
    const startX = useSharedValue(keyword.x);
    const startY = useSharedValue(keyword.y);
    const startFontSize = useSharedValue(keyword.fontSize);
    const fontSize = useSharedValue(keyword.fontSize);
    const rotation = useSharedValue(keyword.rotation);
    const sharedKeyword = useSharedValue(keyword.keyword);
    const scale = useSharedValue(1);
    const startScale = useSharedValue(1);
    const [localText, setLocalText] = useState(keyword.keyword);

    useEffect(() => {
        console.log("Keyword Updated:", keyword);
        if (keyword) {
            translateX.value = keyword.x;
            translateY.value = keyword.y;
            fontSize.value = keyword.fontSize;
            rotation.value = keyword.rotation;
            sharedKeyword.value = keyword.keyword;
        }
    }, [keyword]);

    const panGesture = Gesture.Pan()
        .onStart(() => {
            if (editingShared.value) return;

            startX.value = translateX.value;
            startY.value = translateY.value;
        })
        .onUpdate((e) => {
            if (editingShared.value) return;

            const newX = startX.value + e.translationX;
            const newY = startY.value + e.translationY;

            const textWidth = fontSize.value * sharedKeyword.value.length * 0.6;
            const textHeight = fontSize.value * 1.5;

            const minX = 0;
            const maxX = containerWidth - textWidth;
            const minY = 0;
            const maxY = containerHeight - textHeight;

            translateX.value = clamp(newX, minX, maxX);
            translateY.value = clamp(newY, minY, maxY);
        })
        .onEnd(() => {
            const x = translateX.value;
            const y = translateY.value;
            const size = fontSize.value;
            const rot = rotation.value;
            const text = sharedKeyword.value;

            scheduleOnRN(scheduleAddHistory, {
                newX: x,
                newY: y,
                newFontSize: size,
                newRotation: rot,
                newText: text
            });
        });

    const pinchGesture = Gesture.Pinch()
        .onStart(() => {
            startFontSize.value = fontSize.value;
        })
        .onUpdate((e) => {
            scale.value = e.scale;
        })
        .onEnd(() => {
            fontSize.value = clamp(startFontSize.value * scale.value, 12, 120);
            scale.value = withTiming(1, { duration: 100 });

            scheduleOnRN(scheduleAddHistory, {
                newX: translateX.value,
                newY: translateY.value,
                newFontSize: fontSize.value,
                newRotation: rotation.value,
                newText: sharedKeyword.value
            });
        });

    const rotateGesture = Gesture.Rotation()
        .onUpdate(e => {
            rotation.value = e.rotation;
        })
        .onEnd(() => {
            const x = translateX.value;
            const y = translateY.value;
            const size = fontSize.value;
            const rot = rotation.value;
            const text = sharedKeyword.value;
            scheduleOnRN(scheduleAddHistory, {
                newX: x,
                newY: y,
                newFontSize: size,
                newRotation: rot,
                newText: text
            });
        });

    const tapGesture = Gesture.Tap()
        .onEnd(() => {
            editingShared.value = true;
            scheduleOnRN(setEditing, true);
        });

    const gesture = Gesture.Race(
        tapGesture,
        Gesture.Simultaneous(
            panGesture,
            pinchGesture,
            rotateGesture
        )
    );

    const animatedStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { rotateZ: `${rotation.value}rad` },
            { scale: scale.value }
        ],
    }));

    return (
        <>
            {editing && (
                <Modal
                    transparent
                    animationType="fade"
                    visible={editing}
                    onRequestClose={() => {
                        setEditing(false);
                        editingShared.value = false;
                    }}>
                    <Pressable
                        className='absolute inset-0 bg-black/50 flex justify-center items-center z-50'
                        onPress={() => {
                            setEditing(false);
                            editingShared.value = false;
                        }}>
                        <View style={styles.textInputContainer} >
                            <TextInput
                                autoFocus
                                value={localText}
                                onChangeText={(newText) => setLocalText(newText)}
                                onBlur={() => {
                                    setEditing(false);
                                    editingShared.value = false;
                                    sharedKeyword.value = localText;
                                    scheduleOnRN(
                                        addHistory,
                                        {
                                            newX: translateX.value,
                                            newY: translateY.value,
                                            newFontSize: fontSize.value,
                                            newRotation: rotation.value,
                                            newText: localText
                                        }
                                    );
                                }}
                                style={[styles.textInput, styles.text]}
                                className='text-3xl'
                            />
                            <View style={styles.textInputIcon}>
                                <Entypo name="cross" size={26} color="white"
                                    onPress={() => {
                                        setEditing(false);
                                        editingShared.value = false;
                                        scheduleOnRN(scheduleAddHistory, {
                                            newX: translateX.value,
                                            newY: translateY.value,
                                            newFontSize: fontSize.value,
                                            newRotation: rotation.value,
                                            newText: localText,
                                            isDelete: true
                                        });
                                    }} />
                            </View>
                        </View>
                    </Pressable>
                </Modal>
            )}
            <GestureDetector gesture={gesture}>
                <Animated.View style={[animatedStyle]}>
                    <Animated.Text style={[styles.text, { fontSize: fontSize.value }]}>
                        {keyword.keyword}
                    </Animated.Text>
                </Animated.View>
            </GestureDetector>
        </>
    );
};

const styles = StyleSheet.create({
    text: {
        fontWeight: 'bold',
        color: '#333',
        backgroundColor: 'white',
        padding: 8,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#ccc',
        paddingVertical: 4,
        paddingHorizontal: 20,
    },
    textInputContainer: {
        position: 'relative',
    },
    textInputIcon: {
        position: 'absolute',
        right: -10,
        top: -16,
        backgroundColor: 'black',
        borderWidth: 1,
        borderRadius: '100%',
        padding: 2,
    },
    textInput: {
        shadowColor: '#000',
        shadowOffset: { width: 5, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    }
});

export default DraggableText;