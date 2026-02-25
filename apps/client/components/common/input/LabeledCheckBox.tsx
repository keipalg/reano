import { Pressable, Text, View } from "react-native";

type LabeledCheckBoxProps = {
    label: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
}

const LabeledCheckBox = ({
    label,
    value,
    onValueChange,
}: LabeledCheckBoxProps) => {
    return (
        <Pressable className="flex-row items-center" onPress={() => onValueChange(!value)}>
            <View className={`py-3 px-5 border  rounded-full justify-center items-center ${value ? 'bg-black text-white' : 'bg-white text-black'}`}>
                <Text className={value ? 'text-white' : 'text-black'}>{label}</Text>
            </View>
        </Pressable>
    );
}

export default LabeledCheckBox;