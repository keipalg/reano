import { TouchableOpacity, ActivityIndicator } from "react-native";
import {
    ToolbarRow,
    TopBarControlsContainer,
} from "../common/toolbars/TopBarControls";
import { ReanoIcon } from "../common/icons/ReanoIcon";

type ArToolBarProps = {
    showLabels?: boolean;
    onSaveScene?: () => void;
    onReset?: () => void;
    isSaving?: boolean;
};

export const ArToolBar = ({
    showLabels = false,
    onSaveScene,
    onReset,
    isSaving = false,
}: ArToolBarProps) => {
    return (
        <TopBarControlsContainer>
            <ToolbarRow label="Reset" showLabel={showLabels}>
                <TouchableOpacity
                    className="w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center"
                    onPress={onReset}
                    disabled={isSaving}
                >
                    <ReanoIcon name={"restart"} />
                </TouchableOpacity>
            </ToolbarRow>
            <ToolbarRow label="Save Scene" showLabel={showLabels}>
                <TouchableOpacity
                    className="w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center"
                    onPress={onSaveScene}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <ActivityIndicator size="small" color="#000" />
                    ) : (
                        <ReanoIcon name={"save"} />
                    )}
                </TouchableOpacity>
            </ToolbarRow>
        </TopBarControlsContainer>
    );
};
