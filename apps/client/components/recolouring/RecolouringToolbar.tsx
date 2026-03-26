import { ActivityIndicator, View } from "react-native";
import ActionIconButtonFilled from "@/components/common/button/ActionIconButtonFilled";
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
    saveActive?: boolean;
    onPolish?: () => void;
    isEnhancePending?: boolean;
    polishDone?: boolean;
    // When true (during onboarding), shows a text label pill to the left of each button.
    showLabels?: boolean;
    // When true, dims all toolbar rows.
    dimButtons?: boolean;
    // Refs for the polish row elements, used to spotlight them separately during onboarding.
    polishButtonRef?: RefObject<View | null>;
    polishLabelRef?: RefObject<View | null>;
};

export default function RecolouringToolbar({
    isPreviewMode,
    onTogglePreview,
    onSave,
    isSavePending = false,
    saveActive = false,
    onPolish,
    isEnhancePending = false,
    polishDone = false,
    showLabels = false,
    dimButtons = false,
    polishButtonRef,
    polishLabelRef,
}: Props) {
    return (
        <TopBarControlsContainer>
            <ToolbarRow
                label="Hide Menus"
                showLabel={showLabels}
                dim={dimButtons}
            >
                <ActionIconButtonFilled
                    name={isPreviewMode ? "eye-close" : "eye-open"}
                    onPress={onTogglePreview}
                />
            </ToolbarRow>
            {!isPreviewMode && (
                <>
                    <ToolbarRow
                        label="Save Image"
                        showLabel={showLabels}
                        dim={
                            dimButtons || (!onSave && !showLabels) || saveActive
                        }
                    >
                        {isSavePending ? (
                            <View className="w-12 h-12 self-center rounded-full bg-reano-neutral-30 items-center justify-center">
                                <ActivityIndicator size="small" color="#fff" />
                            </View>
                        ) : (
                            <ActionIconButtonFilled
                                name="save"
                                onPress={onSave}
                                disabled={!onSave || saveActive}
                            />
                        )}
                    </ToolbarRow>
                    <ToolbarRow
                        label="Polish Image"
                        showLabel={showLabels}
                        dim={
                            dimButtons ||
                            (!onPolish && !showLabels) ||
                            polishDone
                        }
                        labelRef={polishLabelRef}
                    >
                        {isEnhancePending ? (
                            <View className="w-12 h-12 self-center rounded-full bg-reano-neutral-30 items-center justify-center">
                                <ActivityIndicator size="small" color="#fff" />
                            </View>
                        ) : (
                            <ActionIconButtonFilled
                                ref={polishButtonRef}
                                name="polish"
                                onPress={onPolish}
                                disabled={!onPolish || polishDone}
                            />
                        )}
                    </ToolbarRow>
                </>
            )}
        </TopBarControlsContainer>
    );
}
