import {
    ActivityIndicator,
    Pressable,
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
        <View className="absolute right-8 gap-2 z-10" style={{ top: top + 16 }}>
            <TouchableOpacity
                className="w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center"
                onPress={onTogglePreview}
            >
                <ReanoIcon name={isPreviewMode ? "eye-close" : "eye-open"} />
            </TouchableOpacity>
            {!isPreviewMode && (
                <>
                    <Pressable
                        className={`w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center${!onSave || isEnhancePending ? " opacity-35" : ""}`}
                        onPress={onSave}
                        disabled={isSavePending || isEnhancePending || !onSave}
                    >
                        {({ pressed }) =>
                            isSavePending ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <ReanoIcon
                                    name={pressed ? "save-active" : "save"}
                                />
                            )
                        }
                    </Pressable>
                    <TouchableOpacity
                        className={`w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center${!onPolish ? " opacity-35" : ""}`}
                        onPress={onPolish}
                        disabled={isEnhancePending || !onPolish}
                    >
                        {isEnhancePending ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <ReanoIcon name="polish" />
                        )}
                    </TouchableOpacity>
                </>
            )}
        </View>
    );
}
