import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { reanoColors } from "@/constants/colors";

export default function ButtonSmall({
    onPress,
    children,
    className,
}: {
    onPress?: () => void;
    children: string;
    className?: string;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`rounded-lg px-6 py-3 items-center justify-center ${className ?? ""}`}
        >
            {({ pressed }) => (
                <>
                    <View
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: pressed
                                ? reanoColors.neutral[20]
                                : reanoColors.neutral[100],
                            borderRadius: 8,
                        }}
                    />
                    <Text
                        style={{
                            fontFamily: "RethinkSans_600SemiBold",
                            color: pressed
                                ? reanoColors.neutral[100]
                                : reanoColors.neutral[0],
                        }}
                        className="text-sm"
                    >
                        {children}
                    </Text>
                </>
            )}
        </Pressable>
    );
}
