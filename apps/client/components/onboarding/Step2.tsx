import { View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

export default function Step2() {
    const player = useVideoPlayer(
        require("@/assets/videos/onboarding-2.mov"),
        (p) => {
            p.loop = true;
            p.muted = true;
            p.play();
        },
    );

    return (
        <View className="flex-1">
            {/* 46px horizontal margin matches Figma spec (2.88rem each side) */}
            <View style={{ paddingHorizontal: 46 }}>
                <VideoView
                    player={player}
                    style={{ width: "100%", aspectRatio: 283 / 387 }}
                    contentFit="contain"
                    nativeControls={false}
                />
            </View>
            <View className="px-8 pt-6 gap-3">
                <Heading size="3xl" className="text-typography-900 text-center">
                    See furniture in your{"\n"}real room
                </Heading>
                <Text
                    size="md"
                    className="text-typography-500 text-center leading-relaxed"
                >
                    Get personalized furniture recommendations, based on your
                    style, then place them in your space using AR to see how
                    exactly they'll look.
                </Text>
            </View>
        </View>
    );
}
