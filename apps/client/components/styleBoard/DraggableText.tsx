import Entypo from '@expo/vector-icons/Entypo';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Gesture, GestureDetector, TextInput } from 'react-native-gesture-handler';
import { useRef, useState } from 'react';
import { scheduleOnRN } from 'react-native-worklets';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
type DraggableTextProps = {
    text: string;
    index: number;
    editTextHandler: (index: number, newText: string) => void;
    deleteTextHandler: (index: number) => void;
};
const DraggableText = ({ text, index, editTextHandler, deleteTextHandler }: DraggableTextProps) => {

    const [editing, setEditing] = useState(false);
    const editingShared = useSharedValue(false);

    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const scale = useSharedValue(1);
    const rotation = useSharedValue(0);

    const panContext = useRef({ x: 0, y: 0 });

    const panGesture = Gesture.Pan()
        .onStart(() => {
            if (editingShared.value) return;

            panContext.current = {
                x: translateX.value,
                y: translateY.value,
            };
        })
        .onUpdate(e => {
            if (editingShared.value) return;
            translateX.value = panContext.current.x + e.translationX;
            translateY.value = panContext.current.y + e.translationY;
        });

    const longPressGesture = Gesture.LongPress()
        .minDuration(600)
        .onStart(() => {
            editingShared.value = true;
            scheduleOnRN(setEditing, true);
        });

    const pinchGesture = Gesture.Pinch().onUpdate(e => {
        scale.value = e.scale;
    });

    const rotateGesture = Gesture.Rotation().onUpdate(e => {
        rotation.value = e.rotation;
    });

    const gesture = Gesture.Exclusive(
        longPressGesture,
        Gesture.Simultaneous(
            panGesture,
            pinchGesture,
            rotateGesture
        )
    );

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.value },
            { translateY: translateY.value },
            { scale: scale.value },
            { rotateZ: `${rotation.value}rad` },
        ],
    }));

    return (
        <GestureDetector gesture={gesture}>
            <Animated.View
                style={[
                    {
                        position: 'absolute',
                        left: SCREEN_WIDTH / 4,
                        top: SCREEN_HEIGHT / 4,
                    },
                    animatedStyle,
                ]}
            >
                {editing ? (
                    <View style={styles.textInputContainer} >
                        <TextInput
                            autoFocus
                            value={text}
                            onBlur={() => {
                                setEditing(false);
                                editingShared.value = false;
                            }}
                            style={[styles.textInput, styles.text]}
                            onChangeText={(newText) => editTextHandler(index, newText)}
                        />
                        <View style={styles.textInputIcon}>
                            <Entypo name="cross" size={24} color="black" onPress={() => deleteTextHandler(index)} />
                        </View>
                    </View>
                ) : (
                    <Text style={styles.text}>
                        {text}
                    </Text>
                )}
            </Animated.View>
        </GestureDetector>
    );
};

const styles = StyleSheet.create({
    text: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#333',
        backgroundColor: 'white',
        padding: 8,
        borderRadius: 6,
        paddingVertical: 4,
        paddingHorizontal: 20,
    },
    textInputContainer: {
        position: 'relative',
    },
    textInputIcon: {
        position: 'absolute',
        right: -10,
        top: -10,
        backgroundColor: 'white',
        borderRadius: 12,
    },
    textInput: {
        shadowColor: '#000',
        shadowOffset: { width: 5, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    }
});

export default DraggableText;