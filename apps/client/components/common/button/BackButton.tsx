import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function BackButton({ onPress }: { onPress?: () => void }) {
    const router = useRouter();
    const { top } = useSafeAreaInsets();

    return (
        <TouchableOpacity
            style={[styles.button, { top: top + 16 }]}
            onPress={onPress ?? (() => router.back())}
        >
            {/* TODO update to appropriate icon as in the design */}
            <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        position: "absolute",
        left: 16,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.4)",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10,
    },
});
