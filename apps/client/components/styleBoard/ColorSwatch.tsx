import { Color, draftVb, useStyleBoardStore } from "@/store/styleBoardStore";
import AntDesign from "@expo/vector-icons/build/AntDesign";
import Entypo from "@expo/vector-icons/build/Entypo";
import { useState } from "react";
import { Pressable, View } from "react-native";

type ColorSwatchProps = {
    color: Color;
    isSelected?: boolean;
    setShowColorPickerModal: React.Dispatch<React.SetStateAction<boolean>>;
    setPickedColor: React.Dispatch<React.SetStateAction<Color | null>>;
    onColorChange: (color: Color) => void;
    onDeleteColor: (color: Color) => void;
};

const ColorSwatch = ({ color, isSelected = false, setShowColorPickerModal, setPickedColor, onColorChange, onDeleteColor }: ColorSwatchProps) => {
    const [showDelete, setShowDelete] = useState(false);

    const showBorder = isSelected || showDelete;

    return (
        <View className="flex-row justify-center mb-1">
            <View className="relative">
                <Pressable
                    className="m-0.5"
                    onPress={() => {
                        if (!color.id) return;
                        setShowColorPickerModal(true);
                        setPickedColor({
                            id: color.id,
                            hexCode: color.hexCode,
                            dominant: color.dominant,
                        });
                    }}
                    onLongPress={() => setShowDelete(true)}
                >
                    <View
                        className={`rounded-full items-center justify-center ${showBorder ? 'border-2 shadow' : ''}`}
                        style={{ width: 54, height: 54, backgroundColor: color.hexCode, ...(showBorder ? { borderColor: '#262626' } : {}) }}
                    />
                </Pressable>
                <Pressable
                    className={`absolute top-0 right-0 p-1 rounded-full bg-black ${showDelete ? 'block' : 'hidden'}`}
                    onPress={() => {
                        onDeleteColor(color);
                        setShowDelete(false);
                    }}
                >
                    <Entypo name="cross" size={16} color="white" />
                </Pressable>
            </View>
        </View>
    );
};

export default ColorSwatch;