import { View } from "react-native";

export default function PaginationDots({
    count,
    activeIndex,
}: {
    count: number;
    activeIndex: number;
}) {
    if (count <= 1) return <View className="mt-3" />;

    return (
        <View className="flex-row justify-center gap-1 mt-3">
            {Array.from({ length: count }).map((_, idx) => (
                <View
                    key={idx}
                    className={`w-2 h-2 rounded-full ${idx === activeIndex ? "bg-[#1a1a1a]" : "bg-gray-300"}`}
                />
            ))}
        </View>
    );
}
