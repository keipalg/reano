import { Color, draftVb, useStyleBoardStore } from "@/store/styleBoardStore";
import AntDesign from "@expo/vector-icons/build/AntDesign";
import Entypo from "@expo/vector-icons/build/Entypo";
import { useState } from "react";
import { Pressable, View } from "react-native";

type ColorSwatchProps = {
    color: Color;
    setShowColorPickerModal: React.Dispatch<React.SetStateAction<boolean>>;
    setPickedColor: React.Dispatch<React.SetStateAction<Color | null>>;
    onColorChange: (color: Color) => void;
    onDeleteColor: (color: Color) => void;
};

const ColorSwatch = ({ color, setShowColorPickerModal, setPickedColor, onColorChange, onDeleteColor }: ColorSwatchProps) => {
    const [showDelete, setShowDelete] = useState(false);

    return (
        <View className="flex-row gap-2 justify-center mb-2">
            <View className="relative">
                <Pressable
                    className={`w-14 h-14 rounded-full m-1 items-center justify-center ${showDelete ? 'shadow' : ''}`}
                    style={{ backgroundColor: color.hexCode }}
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
                />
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