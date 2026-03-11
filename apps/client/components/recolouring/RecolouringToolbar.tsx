import {
    ActivityIndicator,
    Pressable,
    TouchableOpacity,
    View,
} from "react-native";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import {
    TopBarControlsContainer,
    ToolbarRow,
} from "@/components/common/toolbars/TopBarControls";
import type { RefObject } from "react";

type Props = {
    isPreviewMode: boolean;
    onTogglePreview: () => void;
    onSave?: () => void;
    isSavePending?: boolean;
    onPolish?: () => void;
    isEnhancePending?: boolean;
    // When true (during onboarding), shows a text label pill to the left of each button.
    showLabels?: boolean;
    // Refs for the polish row elements, used to spotlight them separately during onboarding.
    polishButtonRef?: RefObject<View | null>;
    polishLabelRef?: RefObject<View | null>;
};

export default function RecolouringToolbar({
    isPreviewMode,
    onTogglePreview,
    onSave,
    isSavePending = false,
    onPolish,
    isEnhancePending = false,
    showLabels = false,
    polishButtonRef,
    polishLabelRef,
}: Props) {
    return (
        <TopBarControlsContainer>
            <ToolbarRow label="Hide Menus" showLabel={showLabels}>
                <TouchableOpacity
                    className="w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center"
                    onPress={onTogglePreview}
                >
                    <ReanoIcon
                        name={isPreviewMode ? "eye-close" : "eye-open"}
                    />
                </TouchableOpacity>
            </ToolbarRow>
            {!isPreviewMode && (
                <>
                    <ToolbarRow label="Save Image" showLabel={showLabels}>
                        <Pressable
                            className={`w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center${!onSave || isEnhancePending ? " opacity-35" : ""}`}
                            onPress={onSave}
                            disabled={
                                isSavePending || isEnhancePending || !onSave
                            }
                        >
                            {({ pressed }) =>
                                isSavePending ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#fff"
                                    />
                                ) : (
                                    <ReanoIcon
                                        name={pressed ? "save-active" : "save"}
                                    />
                                )
                            }
                        </Pressable>
                    </ToolbarRow>
                    <ToolbarRow
                        label="Polish Image"
                        showLabel={showLabels}
                        labelRef={polishLabelRef}
                    >
                        <TouchableOpacity
                            ref={polishButtonRef}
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
                    </ToolbarRow>
                </>
            )}
        </TopBarControlsContainer>
    );
}
