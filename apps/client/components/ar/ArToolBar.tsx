import {
    ToolbarRow,
    TopBarControlsContainer,
} from "../common/toolbars/TopBarControls";
import ActionIconButtonFilled from "../common/button/ActionIconButtonFilled";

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
                <ActionIconButtonFilled
                    name="restart"
                    size={48}
                    onPress={onReset}
                    disabled={isSaving}
                />
            </ToolbarRow>
            <ToolbarRow label="Save Scene" showLabel={showLabels}>
                <ActionIconButtonFilled
                    name="save"
                    size={48}
                    onPress={onSaveScene}
                    disabled={isSaving}
                />
            </ToolbarRow>
        </TopBarControlsContainer>
    );
};
