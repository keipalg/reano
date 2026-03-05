import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
    isPreviewMode: boolean;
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
                <ReanoIcon
                    name={isPreviewMode ? "eye-close" : "eye-open"}
                    size={22}
                />
            </TouchableOpacity>
            {!isPreviewMode && (
                <>
                    <Pressable
                        style={[styles.button, !onSave && styles.inactive]}
                        onPress={onSave}
                        disabled={isSavePending || !onSave}
                    >
                        {({ pressed }) =>
                            isSavePending ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <ReanoIcon
                                    name={pressed ? "save-active" : "save"}
                                    size={22}
                                />
                            )
                        }
                    </Pressable>
                    <TouchableOpacity
                        style={[styles.button, !onPolish && styles.inactive]}
                        onPress={onPolish}
                        disabled={isEnhancePending || !onPolish}
                    >
                        {isEnhancePending ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <ReanoIcon name="polish" size={22} />
                        )}
                    </TouchableOpacity>
                </>
            )}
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
