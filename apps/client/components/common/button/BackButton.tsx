import { useRouter } from "expo-router";
import { Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";

export default function BackButton({ onPress }: { onPress?: () => void }) {
    const router = useRouter();
    const { top } = useSafeAreaInsets();

    return (
        <Pressable
            className="absolute left-8 w-12 h-12 rounded-full bg-reano-neutral-30 items-center justify-center z-10"
            style={{ top: top + 16 }}
            onPress={onPress ?? (() => router.back())}
        >
            {({ pressed }) => (
                <ReanoIcon name={pressed ? "back-active" : "back"} size={24} />
            )}
        </Pressable>
    );
}
