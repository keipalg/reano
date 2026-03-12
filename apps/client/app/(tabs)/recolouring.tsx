import EmptyState from "@/components/common/EmptyState";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import { ThumbnailCardProps } from "@/components/common/cards/ThumbnailCard";
import ThumbnailGrid from "@/components/grid/ThumbnailGrid";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { useArScreenshots } from "@/hooks/recolouring/useArScreenshots";
import { useRecolouredImages } from "@/hooks/recolouring/useRecolouredImages";
import { useRecolouringStore } from "@/store/recolouringStore";
import * as FileSystem from "expo-file-system/legacy";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, {
    Defs,
    Rect,
    Stop,
    LinearGradient as SvgLinearGradient,
} from "react-native-svg";

export default function RecolouringScreen() {
    const router = useRouter();
    const setImageUri = useRecolouringStore((state) => state.setImageUri);
    const setImageMimeType = useRecolouringStore(
        (state) => state.setImageMimeType,
    );
    const setSceneId = useRecolouringStore((state) => state.setSceneId);
    const {
        recolouredImages,
        isLoading: isLoadingRecoloured,
        error: recolouredError,
    } = useRecolouredImages();
    const {
        screenshots,
        isLoading: isLoadingScreenshots,
        error: screenshotsError,
    } = useArScreenshots();

    const isLoading = isLoadingRecoloured || isLoadingScreenshots;
    const error = recolouredError ?? screenshotsError;

    type GridSource =
        | { kind: "recoloured"; index: number }
        | { kind: "screenshot"; index: number };

    const { gridItems, gridSources } = useMemo(() => {
        const items: ThumbnailCardProps[] = [];
        const sources: GridSource[] = [];

        recolouredImages.forEach(({ record, thumbnailUrl }, i) => {
            items.push({
                imageUrl: thumbnailUrl,
                title:
                    [
                        record.area
                            ? record.area.charAt(0).toUpperCase() +
                              record.area.slice(1)
                            : "",
                        record.hexCode,
                    ]
                        .filter(Boolean)
                        .join(" ") || "Recoloured",
            });
            sources.push({ kind: "recoloured", index: i });
        });

        screenshots.forEach((ss, i) => {
            items.push({
                imageUrl: ss.url ?? undefined,
                title: ss.sceneTitle ?? "Untitled Scene",
            });
            sources.push({ kind: "screenshot", index: i });
        });

        return { gridItems: items, gridSources: sources };
    }, [recolouredImages, screenshots]);

    function handleGalleryImagePress(index: number) {
        const source = gridSources[index];
        if (source.kind === "recoloured") {
            const img = recolouredImages[source.index];
            if (!img.url) return;
            setImageUri(img.url);
            setImageMimeType("image/jpeg");
            setSceneId(img.record.sceneId ?? null);
        } else {
            const ss = screenshots[source.index];
            if (!ss.url) return;
            setImageUri(ss.url);
            setImageMimeType("image/png");
            setSceneId(ss.sceneId ?? null);
        }
        router.push("/recolouring/preview");
    }

    async function handleTakePhoto() {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") return;

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            allowsEditing: false,
        });

        if (result.canceled) return;

        const asset = result.assets[0];
        const MAX = 1920;
        const resizeBy =
            asset.width >= asset.height ? { width: MAX } : { height: MAX };
        const imageRef = await ImageManipulator.manipulate(asset.uri)
            .resize(resizeBy)
            .renderAsync();
        const manipulated = await imageRef.saveAsync({
            compress: 0.8,
            format: SaveFormat.JPEG,
        });
        const dest = `${FileSystem.cacheDirectory}recolour_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: manipulated.uri, to: dest });
        setImageUri(dest);
        setImageMimeType("image/jpeg");
        router.push("/recolouring/preview");
    }

    async function handlePickFromDevice() {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: false,
        });

        if (result.canceled) return;

        const asset = result.assets[0];
        const MAX = 1920;
        const resizeBy =
            asset.width >= asset.height ? { width: MAX } : { height: MAX };
        const imageRef = await ImageManipulator.manipulate(asset.uri)
            .resize(resizeBy)
            .renderAsync();
        const manipulated = await imageRef.saveAsync({
            compress: 0.8,
            format: SaveFormat.JPEG,
        });
        // Copy to a plain cache path so Skia's useImage can load it.
        // ImageManipulator saves to a URL-encoded subdirectory (e.g. %40app-name)
        // which expo-image decodes natively but Skia's file loader cannot resolve.
        const dest = `${FileSystem.cacheDirectory}recolour_${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: manipulated.uri, to: dest });
        const oldKb = asset.fileSize ? (asset.fileSize / 1024).toFixed(1) : "?";
        const compressedInfo = await FileSystem.getInfoAsync(dest);
        const newKb = compressedInfo.exists
            ? (compressedInfo.size / 1024).toFixed(1)
            : "?";
        console.log(
            `[RecolouringScreen] Compressed image from ${asset.width}x${asset.height} to ${manipulated.width}x${manipulated.height}` +
                ` (old size: ${oldKb} KB, new size: ${newKb} KB)`,
        );
        setImageUri(dest);
        setImageMimeType("image/jpeg");
        router.push("/recolouring/preview");
    }

    return (
        <View className="flex-1 bg-reano-neutral-0 px-8">
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 160 }}
                showsVerticalScrollIndicator={false}
            >
                <SafeAreaView
                    edges={["top", "left", "right"]}
                    className="pt-6 pb-2"
                >
                    <Heading className="font-body text-reano-h1">
                        Image Recolouring
                    </Heading>
                    <Text className="font-body text-reano-h2 mt-4">
                        Gallery Images
                    </Text>
                </SafeAreaView>

                {error && (
                    <Box className="bg-red-100 p-3 rounded-md mb-4">
                        <Text className="text-red-800 text-sm">{error}</Text>
                    </Box>
                )}
                {isLoading ? (
                    <HStack className="justify-center py-12">
                        <ActivityIndicator size="large" />
                    </HStack>
                ) : recolouredImages.length === 0 ? (
                    <EmptyState
                        title="Your Gallery Is Empty"
                        description="Get started by choosing your own photos or taking screenshots from the AR scene."
                    />
                ) : (
                    <ThumbnailGrid
                        items={gridItems}
                        columns={3}
                        onItemPress={handleGalleryImagePress}
                    />
                )}
            </ScrollView>

            <View className="absolute bottom-0 left-0 right-0 px-8 pb-6 pt-12">
                <Svg
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                    }}
                    pointerEvents="none"
                >
                    <Defs>
                        <SvgLinearGradient
                            id="fade"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <Stop
                                offset="0"
                                stopColor="white"
                                stopOpacity="0"
                            />
                            <Stop
                                offset="1"
                                stopColor="white"
                                stopOpacity="1"
                            />
                        </SvgLinearGradient>
                    </Defs>
                    <Rect width="100%" height="100%" fill="url(#fade)" />
                </Svg>
                <View className="flex-col gap-3">
                    <PrimaryButton
                        onPress={handleTakePhoto}
                        className="h-14 flex-1"
                        icon="takephoto-primary"
                        iconPressed="takephoto"
                        alignLeft
                    >
                        Take a Photo
                    </PrimaryButton>
                    <PrimaryButton
                        onPress={handlePickFromDevice}
                        className="h-14 flex-1"
                        icon="imagelibrary-primary"
                        iconPressed="imagelibrary"
                        alignLeft
                    >
                        My Photos
                    </PrimaryButton>
                </View>
            </View>
        </View>
    );
}
