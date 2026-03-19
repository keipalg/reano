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
            <View className={`py-3 px-5 border-2 rounded-full justify-center items-center ${value ? 'bg-reano-main-100 border-reano-main-100' : 'bg-white border-reano-neutral-50'}`}>
                <Text className={value ? 'text-white' : 'text-reano-neutral-50'}>{label}</Text>
            </View>
        </Pressable>
    );
}

export default LabeledCheckBox;