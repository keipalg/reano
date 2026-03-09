import { useEffect, useRef } from "react";
import { Pressable, TextInput, View } from "react-native";

import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

type Props = {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
};

export default function SearchBar({
    value,
    onChangeText,
    placeholder = "Search by name...",
}: Props) {
    const inputRef = useRef<TextInput>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    return (
        <View
            style={{
                flexDirection: "row",
                alignItems: "center",
                width: 285,
                height: 40,
                paddingHorizontal: 16,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: "#DEDEDE",
                backgroundColor: "#FFF",
            }}
        >
            <ReanoIcon name="search" size={18} color="#9CA3AF" />
            <TextInput
                ref={inputRef}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#9CA3AF"
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                className="flex-1 mx-2 text-sm text-gray-900 py-0"
            />
            {value.length > 0 && (
                <Pressable onPress={() => onChangeText("")} hitSlop={8}>
                    <ReanoIcon name="close" size={18} color="#9CA3AF" />
                </Pressable>
            )}
        </View>
    );
}
