import { useEffect } from 'react';
import { Image } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { clamp, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

export type DraggableImageType = {
    id: string;
    uri: string;
    width: number;
    height: number;
    x: number;
    y: number;
    rotation: number;
    zIndex: number;
    isNew?: boolean;
};

type DraggableImageProps = {
    img: DraggableImageType;
    containerWidth: number;
    containerHeight: number;
    imgLength?: number;
    imgNum?: number;
    onLoad?: () => void;
};

const DraggableImage = ({ img, containerWidth, containerHeight, imgLength, imgNum, onLoad }: DraggableImageProps) => {
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const startX = useSharedValue(0);
    const startY = useSharedValue(0);
    const rotation = useSharedValue(0);

    const imgWidth = useSharedValue(img.width);
    const imgHeight = useSharedValue(img.height);
    const savedImgWidth = useSharedValue(200);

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
        });

    const pinchGesture = Gesture.Pinch()
        .onStart(() => {
            savedImgWidth.value = imgWidth.value;
        })
        .onUpdate((e) => {
            const newWidth = savedImgWidth.value * e.scale;
            imgWidth.value = newWidth;
            imgHeight.value = newWidth;
        });

    const rotateGesture = Gesture.Rotation().onUpdate(e => {
        rotation.value = e.rotation;
    });

    const gesture = Gesture.Simultaneous(panGesture, pinchGesture, rotateGesture);

    const animatedStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        width: imgWidth.value,
        height: imgHeight.value,
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { rotateZ: `${rotation.value}rad` },
        ],
    }));

    useEffect(() => {
        if (imgNum === undefined) return;

        const COLUMN = 2;
        const GAP = 10;
        const MAX_ROW = 3;
        if (img.isNew) {
            const initialSize = 150;
            imgWidth.value = initialSize;
            imgHeight.value = initialSize;
            translateX.value = (containerWidth - initialSize) / 2;
            translateY.value = (containerHeight - initialSize) / 2;

            img.isNew = false;
        } else {
            const col = imgNum % COLUMN;
            const row = Math.floor(imgNum / COLUMN) % MAX_ROW;

            const cellWidth = containerWidth / COLUMN - GAP * 2;

            imgWidth.value = cellWidth;
            imgHeight.value = cellWidth;

            translateX.value = col * (cellWidth + GAP);
            translateY.value = row * (cellWidth + GAP);
        }
    }, [containerWidth]);

    return (
        <GestureDetector gesture={gesture}>
            <Animated.View style={animatedStyle}>
                <Image
                    source={{ uri: img.uri }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                    onLoad={onLoad} />
            </Animated.View>
        </GestureDetector>
    );
};

export default DraggableImage;