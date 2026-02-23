import { Ionicons } from "@expo/vector-icons";
import {
    ActivityIndicator,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
    isPreviewMode: boolean;
    // TODO: onTogglePreview — hides BackButton, ColorBar, and the bookmark/wand buttons;
    // switches icon to eye-off-outline; tapping again restores all elements.
    onTogglePreview: () => void;
    onSave?: () => void;
    isSavePending?: boolean;
    onPolish?: () => void;
    isEnhancePending?: boolean;
};

export default function RecolouringToolbar({
    isPreviewMode,
    onTogglePreview,
    onSave,
    isSavePending = false,
    onPolish,
    isEnhancePending = false,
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
            <TouchableOpacity
                style={[styles.button, !onSave && styles.inactive]}
                onPress={onSave}
                disabled={isSavePending || !onSave}
            >
                {isSavePending ? (
                    <ActivityIndicator size="small" color="#fff" />
                ) : (
                    <Ionicons name="bookmark-outline" size={22} color="#fff" />
                )}
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.button, !onPolish && styles.inactive]}
                onPress={onPolish}
                disabled={isEnhancePending || !onPolish}
            >
                {isEnhancePending ? (
                    <ActivityIndicator size="small" color="#fff" />
                ) : (
                    <Ionicons
                        name="color-wand-outline"
                        size={22}
                        color="#fff"
                    />
                )}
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
    inactive: {
        opacity: 0.35,
    },
});
