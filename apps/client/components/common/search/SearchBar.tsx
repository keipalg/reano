import { useEffect, useRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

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
        <View className="flex-row items-center border border-gray-200 rounded-full bg-gray-50 px-3 h-10 flex-1">
            <Ionicons name="search-outline" size={18} color="#9CA3AF" />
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
                    <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                </Pressable>
            )}
        </View>
    );
}
