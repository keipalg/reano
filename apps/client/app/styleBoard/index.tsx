import { useEffect, useRef, useState } from "react";
import { captureRef } from "react-native-view-shot";
import { View, Alert, Button, Pressable, Dimensions } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import DraggableImage, { DraggableImageType } from "@/components/styleBoard/DraggableImage";
import { AntDesign, Entypo } from "@expo/vector-icons";
import useCreateStyleBoard from "@/hooks/styleBoard/useCreateStyleBoard";
import { localImage, remoteImage, useStyleBoardStore } from "@/store/styleBoardStore";
import { useSearchParams } from "expo-router/build/hooks";
import pickImageHandler from "@/components/styleBoard/pickImageHandler";
import { Spinner } from "@/components/ui/spinner";
import { router, Stack } from "expo-router";
import DraggableText from "@/components/styleBoard/DraggableText";

const StyleBoardEditorScreen = () => {
    const params = useSearchParams();
    const { createStyleBoard, isPending, isError } = useCreateStyleBoard();
    const { images, setImages, roomTypeIds, selectRoomTypes, remoteVbDetail, setRemoteVbDetail } = useStyleBoardStore();

    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const [showModal, setShowModal] = useState(false);

    const [loadedCount, setLoadedCount] = useState(0);

    const editorRef = useRef<View>(null);
    const captureStyleBoard = async () => {
        if (!editorRef.current) return null;

        try {
            const uri = await captureRef(editorRef, {
                format: "png",
                quality: 1,
                result: "tmpfile",
            });

            if (!uri) return null;
            return uri;
        } catch (err) {
            console.error(err);
            return null;
        }
    };

    const hasCreatedRef = useRef(false);

    useEffect(() => {
        if (
            params.get("isNew") === "true" &&
            containerSize.width > 0 &&
            loadedCount === images.length &&
            !hasCreatedRef.current
        ) {

            hasCreatedRef.current = true;

            (async () => {
                const uri = await captureStyleBoard();

                if (uri && images && roomTypeIds) {
                    try {
                        const result = await createStyleBoard({
                            images,
                            roomTypeIds,
                            screenshotUri: uri,
                        });
                        setRemoteVbDetail(result);

                    } catch (error) {
                        Alert.alert("Error", "Failed to create style board");
                    }
                }
            })();
        }
    }, [containerSize, loadedCount]);

    const mapToDraggableImage = (img: localImage | remoteImage): DraggableImageType => {
        if ('file' in img) {
            // localImage
            return {
                id: img.meta.id,
                uri: img.file.uri,
                width: img.meta.width,
                height: img.meta.height,
                x: img.meta.x,
                y: img.meta.y,
                rotation: img.meta.rotation,
                zIndex: img.meta.zIndex,
                isNew: img.isNew,
            };
        } else {
            // remoteImage
            return {
                id: img.id,
                uri: img.url ?? '',
                width: img.width,
                height: img.height,
                x: img.x,
                y: img.y,
                rotation: img.rotation,
                zIndex: img.zIndex,
            };
        }
    };

    return (
        <>
            <Stack.Screen
                options={{
                    title: remoteVbDetail?.title ?? "Style Board Editor",
                    headerLeft: () => (
                        <Pressable
                            className="flex-row justify-center items-center w-10 h-10 rounded-full "
                            onPress={() => router.back()}>
                            <Entypo name="chevron-left" size={24} color="black" />
                        </Pressable>
                    ),
                    headerShown: true,
                }}
            />
            <View className="flex-1 bg-white">
                {/* Overlay */}
                {
                    isPending && (
                        <View className="absolute inset-0 bg-black/50 items-center justify-center z-10">
                            <Spinner size="large" color="#fff" />
                        </View>
                    )
                }

                {/* Style Board Editor */}
                <GestureHandlerRootView className="flex-1">
                    <View className="flex-1 items-center p-3">
                        <View
                            ref={editorRef}
                            collapsable={false}
                            className="flex-1 w-full"
                            onLayout={async (e) => {
                                const { width, height } = e.nativeEvent.layout;
                                setContainerSize({ width, height });
                            }}>
                            {
                                <>
                                    {!remoteVbDetail
                                        ? images.map((img, index) => (
                                            <DraggableImage
                                                key={img.meta.id}
                                                img={mapToDraggableImage(img)}
                                                containerWidth={containerSize.width}
                                                containerHeight={containerSize.height}
                                                imgLength={images.length}
                                                imgNum={index}
                                                onLoad={() => setLoadedCount(prev => prev + 1)}
                                            />
                                        ))
                                        : remoteVbDetail?.images.map((img, index) => (
                                            <DraggableImage
                                                key={img.id}
                                                img={mapToDraggableImage(img)}
                                                containerWidth={containerSize.width}
                                                containerHeight={containerSize.height}
                                                imgLength={remoteVbDetail.images.length}
                                                imgNum={index}
                                                onLoad={() => setLoadedCount(prev => prev + 1)}
                                            />
                                        ))
                                    }
                                </>
                            }

                        </View>
                    </View>
                </GestureHandlerRootView>

                {/* Color Swatches */}
                <View className="flex-row gap-5 justify-center">
                    {
                        remoteVbDetail?.colors.map((color, index) => {
                            if (color == null) {
                                return (
                                    <Pressable
                                        key={index}
                                        style={{ width: 50, height: 50, borderRadius: 25, margin: 5, borderColor: 'black', borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}
                                        onPress={() => setShowModal(() => {
                                            return true;
                                        })}
                                    >
                                        <AntDesign name="plus" size={24} color="black" />
                                    </Pressable>
                                )
                            } else {
                                return (
                                    <Pressable
                                        key={index}
                                        style={{ width: 50, height: 50, backgroundColor: color.hexCode, borderRadius: 25, margin: 5 }}
                                        onPress={() => setShowModal(() => {
                                            return true;
                                        })}
                                    />
                                )
                            }
                        })
                    }
                </View>

                {/* Style Board Bottom Menu */}
                <View className="flex-row gap-5 justify-center pb-8 pt-5 bg-gray-100">
                    <Button title="Save to Gallery" />
                    <Button title="Pick Image" onPress={() => pickImageHandler(images, setImages)} />
                </View>
            </View>
        </>
    );
}

export default StyleBoardEditorScreen;