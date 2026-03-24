import { Color } from "@/store/styleBoardStore";
import { useState } from "react";
import { LayoutChangeEvent, View } from "react-native";

type ColorPaletteRowProps = {
    colors: Color[];
};

const CIRCLE_MARGIN = 4;

const ColorPaletteRow = ({ colors }: ColorPaletteRowProps) => {
    const [rowWidth, setRowWidth] = useState(0);

    if (!colors || colors.length === 0) return null;

    const onLayout = (e: LayoutChangeEvent) => {
        setRowWidth(e.nativeEvent.layout.width);
    };

    const circleSize =
        rowWidth > 0
            ? (rowWidth - colors.length * CIRCLE_MARGIN * 2) /
              Math.max(colors.length, 4)
            : 0;

    return (
        <View className="mt-4" onLayout={onLayout}>
            <View className="flex-row justify-center">
                {colors.map((color, index) => (
                    <View
                        key={color.id ?? index}
                        style={{
                            width: circleSize,
                            height: circleSize,
                            borderRadius: circleSize / 2,
                            backgroundColor: color.hexCode,
                            marginHorizontal: CIRCLE_MARGIN,
                        }}
                    />
                ))}
            </View>
        </View>
    );
};

export default ColorPaletteRow;
