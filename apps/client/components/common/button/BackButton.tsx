import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ActionIconButtonFilled from "./ActionIconButtonFilled";

export default function BackButton({ onPress }: { onPress?: () => void }) {
    const router = useRouter();
    const { top } = useSafeAreaInsets();

    return (
        <ActionIconButtonFilled
            name="back"
            namePressed="back-active"
            onPress={onPress ?? (() => router.back())}
            style={{
                position: "absolute",
                left: 32,
                top: top + 16,
                zIndex: 10,
            }}
        />
    );
}
