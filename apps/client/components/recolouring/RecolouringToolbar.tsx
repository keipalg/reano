import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
    isPreviewMode: boolean;
    // TODO: onTogglePreview — hides BackButton, ColorBar, and the bookmark/wand buttons;
    // switches icon to eye-off-outline; tapping again restores all elements.
    onTogglePreview: () => void;
    // TODO: onBookmark — saves the current recoloured result to the user's style board.
    onBookmark?: () => void;
    // TODO: onBrush (Polish/Magic Wand) — calls the enhance-image API to polish the
    // recoloured image and updates the canvas with the improved result.
    onBrush?: () => void;
};

export default function RecolouringToolbar({
    isPreviewMode,
    onTogglePreview,
    onBookmark,
    onBrush,
}: Props) {
    const { top } = useSafeAreaInsets();

    return (
        <View style={[styles.container, { top: top + 16 }]}>
            <TouchableOpacity style={styles.button} onPress={onTogglePreview}>
                <Ionicons
                    name={isPreviewMode ? "eye-off-outline" : "eye-outline"}
                    size={22}
                    color="#fff"
                />
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={onBookmark}>
                <Ionicons name="bookmark-outline" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={onBrush}>
                <Ionicons name="color-wand-outline" size={22} color="#fff" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        right: 16,
        gap: 8,
        zIndex: 10,
    },
    button: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(0,0,0,0.4)",
        alignItems: "center",
        justifyContent: "center",
    },
});
