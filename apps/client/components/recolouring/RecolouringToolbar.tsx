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
    saveActive?: boolean;
    onPolish?: () => void;
    isEnhancePending?: boolean;
    polishDone?: boolean;
    // When true (during onboarding), shows a text label pill to the left of each button.
    showLabels?: boolean;
    // When true, dims all toolbar rows; polishActive exempts the polish row from dimming.
    dimButtons?: boolean;
    polishActive?: boolean;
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
    polishActive = false,
    polishButtonRef,
    polishLabelRef,
}: Props) {
    return (
        <TopBarControlsContainer>
            <ToolbarRow label="Hide Menus" showLabel={showLabels} dim={dimButtons}>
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
                    <ToolbarRow label="Save Image" showLabel={showLabels} dim={dimButtons || !onSave || isEnhancePending || saveActive}>
                        <Pressable
                            className="w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center"
                            onPress={onSave}
                            disabled={
                                isSavePending || isEnhancePending || !onSave || saveActive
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
                                        name={pressed || saveActive ? "save-active" : "save"}
                                    />
                                )
                            }
                        </Pressable>
                    </ToolbarRow>
                    <ToolbarRow
                        label="Polish Image"
                        showLabel={showLabels}
                        dim={(dimButtons && !polishActive) || !onPolish || polishDone}
                        labelRef={polishLabelRef}
                    >
                        <TouchableOpacity
                            ref={polishButtonRef}
                            className="w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center"
                            onPress={onPolish}
                            disabled={isEnhancePending || !onPolish || polishDone}
                        >
                            {isEnhancePending ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <ReanoIcon name={polishDone ? "polish-active" : "polish"} />
                            )}
                        </TouchableOpacity>
                    </ToolbarRow>
                </>
            )}
        </TopBarControlsContainer>
    );
}
