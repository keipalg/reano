import { View } from "react-native";

type Props = {
    total: number;
    activeIndex: number; // 0-indexed
};

export default function DotsIndicator({ total, activeIndex }: Props) {
    return (
        <View className="flex-row gap-2 justify-center items-center">
            {Array.from({ length: total }).map((_, i) => (
                <View
                    key={i}
                    className={
                        i === activeIndex
                            ? "w-6 h-2 rounded-full bg-black"
                            : "w-2 h-2 rounded-full bg-gray-300"
                    }
                />
            ))}
        </View>
    );
}
