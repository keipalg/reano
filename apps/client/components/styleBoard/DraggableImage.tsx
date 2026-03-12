import { draftVb, localImage, remoteImage, useStyleBoardStore } from '@/store/styleBoardStore';
import Entypo from '@expo/vector-icons/build/Entypo';
import { useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { clamp, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type addHistoryParams = {
    newX: number;
    newY: number;
    newWidth: number;
    newHeight: number;
    newRotation: number;
    isDelete?: boolean;
};

type DraggableImageProps = {
    img: localImage | remoteImage;
    containerWidth: number;
    containerHeight: number;
    imgLength?: number;
    imgNum?: number;
    onLoad?: () => void;
    forceDisableEditing?: boolean;
};

const DraggableImage = ({ img, containerWidth, containerHeight, imgLength, imgNum, onLoad, forceDisableEditing }: DraggableImageProps) => {

    const [editing, setEditing] = useState(false);
    const editingShared = useSharedValue(false);
    const [imageRatio, setImageRatio] = useState(1);
    const historyTimer = useRef<NodeJS.Timeout | null>(null);
    const scheduleAddHistory = (params: addHistoryParams) => {
        if (historyTimer.current) {
            clearTimeout(historyTimer.current);
        }
        historyTimer.current = setTimeout(() => {
            addHistory(params);
            historyTimer.current = null;
        }, 50);
    };
    const addHistory = (params: addHistoryParams) => {
        {
            const { draftStyleBoards, currentStyleBoardIndex, addDraftStyleBoard } = useStyleBoardStore.getState();
            const previousVB = draftStyleBoards && currentStyleBoardIndex >= 0
                ? draftStyleBoards[currentStyleBoardIndex]
                : null;

            if (!previousVB) return;

            if (params.isDelete) {
                const updatedVB: draftVb = {
                    ...previousVB,
                    images: previousVB.images.filter(prevImage => prevImage.id !== img.id),
                };
                addDraftStyleBoard(updatedVB);
                return;
            } else {
                const updatedVB: draftVb = {
                    ...previousVB,
                    images: previousVB.images.map(prevImage =>
                        prevImage.id === img.id
                            ? {
                                ...prevImage,
                                x: params.newX,
                                y: params.newY,
                                width: params.newWidth,
                                height: params.newHeight,
                                rotation: params.newRotation,
                            }
                            : prevImage
                    ),
                };
                addDraftStyleBoard(updatedVB);
            }
        }
    };

    useEffect(() => {
        translateX.value = img.x;
        translateY.value = img.y;
        rotation.value = img.rotation;
    }, [img.x, img.y, img.rotation]);

    useEffect(() => {
        const ratio = img.width / img.height;
        setImageRatio(ratio);
        imgWidth.value = img.width;
        imgHeight.value = img.width / ratio;
    }, [img]);

    useEffect(() => {
        if (forceDisableEditing) {
            setEditing(false);
            editingShared.value = false;
        }
    }, [forceDisableEditing]);

    const translateX = useSharedValue(img.x);
    const translateY = useSharedValue(img.y);
    const startX = useSharedValue(img.x);
    const startY = useSharedValue(img.y);
    const rotation = useSharedValue(img.rotation);

    const imgWidth = useSharedValue(img.width);
    const imgHeight = useSharedValue(img.height);
    const savedImgWidth = useSharedValue(200);

    const tapGesture = Gesture.Tap()
        .onStart(() => {
            editingShared.value = true;
            scheduleOnRN(setEditing, true);
        });

    const panGesture = Gesture.Pan()
        .onStart(() => {
            startX.value = translateX.value;
            startY.value = translateY.value;
        })
        .onUpdate((e) => {
            const newX = startX.value + e.translationX;
            const newY = startY.value + e.translationY;

            const scaledWidth = imgWidth.value;
            const scaledHeight = imgHeight.value;

            const minX = Math.min(0, containerWidth - scaledWidth);
            const maxX = Math.max(0, containerWidth - scaledWidth);
            const minY = Math.min(0, containerHeight - scaledHeight);
            const maxY = Math.max(0, containerHeight - scaledHeight);

            translateX.value = clamp(newX, minX, maxX);
            translateY.value = clamp(newY, minY, maxY);
        })
        .onEnd(() => {
            scheduleOnRN(scheduleAddHistory, {
                newX: translateX.value,
                newY: translateY.value,
                newWidth: imgWidth.value,
                newHeight: imgHeight.value,
                newRotation: rotation.value
            });
        });

    const pinchGesture = Gesture.Pinch()
        .onStart(() => {
            savedImgWidth.value = imgWidth.value;
        })
        .onUpdate((e) => {
            const newWidth = savedImgWidth.value * e.scale;
            imgWidth.value = newWidth;
            imgHeight.value = newWidth / imageRatio;
        })
        .onEnd(() => {
            scheduleOnRN(scheduleAddHistory, {
                newX: translateX.value,
                newY: translateY.value,
                newWidth: imgWidth.value,
                newHeight: imgHeight.value,
                newRotation: rotation.value
            });
        });

    const rotateGesture = Gesture.Rotation()
        .onUpdate(e => {
            rotation.value = e.rotation;
        })
        .onEnd(() => {
            scheduleOnRN(scheduleAddHistory, {
                newX: translateX.value,
                newY: translateY.value,
                newWidth: imgWidth.value,
                newHeight: imgHeight.value,
                newRotation: rotation.value
            });
        });

    const gesture = Gesture.Simultaneous(
        tapGesture,
        panGesture,
        pinchGesture,
        rotateGesture
    );

    const animatedStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        width: imgWidth.value,
        height: imgWidth.value / imageRatio,
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { rotateZ: `${rotation.value}rad` },
        ],
    }));

    return (
        <>
            {editing && (
                <Pressable
                    style={StyleSheet.absoluteFill}
                    className='z-100'
                    onPress={() => {
                        setEditing(false);
                        editingShared.value = false;
                    }}>

                </Pressable>
            )}
            <GestureDetector gesture={gesture}>
                <Animated.View style={animatedStyle}>
                    <View style={styles.imageContainer}>
                        {editing && (
                            <View style={[styles.deleteIcon, { zIndex: 10 }]}>
                                <Entypo name="cross" size={26} color="white"
                                    onPress={() => {
                                        setEditing(false);
                                        editingShared.value = false;
                                        scheduleOnRN(scheduleAddHistory, {
                                            newX: translateX.value,
                                            newY: translateY.value,
                                            newWidth: imgWidth.value,
                                            newHeight: imgHeight.value,
                                            newRotation: rotation.value,
                                            isDelete: true
                                        });
                                    }} />
                            </View>
                        )}
                        <Image
                            source={{ uri: "file" in img ? img.file.uri : img.url }}
                            style={[styles.image, editing ? styles.imageShadow : null]}
                            className={`border-2 ${editing ? 'border-2' : 'border-transparent'}`}
                            resizeMode="contain"
                            onLoad={onLoad} />
                    </View>
                </Animated.View>
            </GestureDetector>
        </>
    );
};

const styles = StyleSheet.create({
    imageContainer: {
        position: 'relative',
    },
    deleteIcon: {
        position: 'absolute',
        right: -12,
        top: -16,
        backgroundColor: 'black',
        borderWidth: 1,
        borderRadius: '100%',
        padding: 2,
        zIndex: 10,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    imageShadow: {
        shadowColor: '#000',
        shadowOffset: { width: 5, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    }
});

export default DraggableImage;