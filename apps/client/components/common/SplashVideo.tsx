import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

const splashVideo = require("@/assets/videos/splash.mp4");

interface Props {
    onFinish: () => void;
}

export function SplashVideo({ onFinish }: Props) {
    const player = useVideoPlayer(splashVideo, (p) => {
        p.loop = false;
        p.muted = true;
        p.play();
    });

    useEffect(() => {
        const sub = player.addListener("playToEnd", onFinish);
        return () => sub.remove();
    }, [player, onFinish]);

    return (
        <View style={styles.container}>
            <VideoView
                player={player}
                style={styles.video}
                nativeControls={false}
                contentFit="cover"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#000",
    },
    video: {
        flex: 1,
    },
});
