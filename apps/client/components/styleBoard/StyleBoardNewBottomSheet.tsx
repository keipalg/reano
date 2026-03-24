import { Dimensions, Image, Pressable, ScrollView, View } from 'react-native';
import { reanoColors } from '@/constants/colors';
import { reanoShadows } from '@/constants/borders';
import Entypo from '@expo/vector-icons/Entypo';
import { Text } from 'react-native';
import { BottomSheetDragIndicator } from '../ui/bottomsheet';
import GorhomBottomSheet, { BottomSheetScrollView, BottomSheetView } from "@gorhom/bottom-sheet";
import { localImage, useStyleBoardStore } from '@/store/styleBoardStore';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import PrimaryButton from '../common/button/PrimaryButton';
import { useRef, useState } from 'react';
import LabeledCheckBox from '../common/input/LabeledCheckBox';
import AntDesign from '@expo/vector-icons/AntDesign';
import { Grid, GridItem } from '../ui/grid';
import { Spinner } from '../ui/spinner';
import { useRouter } from 'expo-router';
import pickImageHandler from './pickImageHandler';
import useRoomType from '@/hooks/styleBoard/useRoomType';
import { useRoomTypeStore } from '@/store/roomTypeStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getHeightsForWidth } from '@/utils/getHeightsForWidth';

const LIMIT_IMAGES = 5;

const StyleBoardNewBottomSheet = () => {
    const router = useRouter();
    const { bottom: bottomInset } = useSafeAreaInsets();
    const sheetRef = useRef<GorhomBottomSheet>(null);
    const currentSelectedRoomType = useRoomTypeStore(
        (state) => state.selectedRoomType,
    );
    const { isNewStyleBoardBottomSheetOpen, closeBottomSheet, addDraftStyleBoard, images, setImages, roomTypeIds, selectRoomTypes } = useStyleBoardStore();
    const animatedIndex = useSharedValue(0);
    const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
    const overlayStyle = useAnimatedStyle(() => {
        const opacity = interpolate(animatedIndex.value, [-1, 0], [0, 0.5]);
        return { opacity };
    });

    const [isPicking, setIsPicking] = useState(false);

    const removeImage = (id: string) => {
        const newImages = images.filter((image) => image.id !== id);
        setImages(newImages);
    };

    const { roomTypes, isLoading, error } = useRoomType();

    return (
        <>
            {/* Overlay */}
            {isNewStyleBoardBottomSheetOpen && (
                <AnimatedPressable
                    pointerEvents="auto"
                    style={[
                        { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'black' },
                        overlayStyle,
                    ]}
                    onPress={() => sheetRef.current?.close()}
                />
            )}
            <GorhomBottomSheet
                ref={sheetRef}
                animatedIndex={animatedIndex}
                index={isNewStyleBoardBottomSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={true}
                maxDynamicContentSize={Dimensions.get('window').height * 0.8}
                enablePanDownToClose={true}
                backgroundStyle={{
                    borderTopLeftRadius: 30,
                    borderTopRightRadius: 30,
                }}
                onClose={() => {
                    closeBottomSheet();
                }}
            >
                <BottomSheetView className="py-8">
                    <Text className='text-2xl font-heading mb-5 px-8'>Create New Style Board</Text>
                    {
                        isLoading ? (
                            <View className="flex-1 justify-center items-center">
                                <Text>Loading room types...</Text>
                            </View>
                        ) : error ? (
                            <View className="flex-1 justify-center items-center">
                                <Text className="text-red-500">Failed to load room types</Text>
                            </View>
                        ) : roomTypes && (
                            <BottomSheetScrollView className="px-8" contentContainerStyle={{ paddingBottom: bottomInset + 8 }}>
                                {
                                    !currentSelectedRoomType && (
                                        <View className='flex-col gap-2 mb-5'>
                                            <Text className="mb-2 w-full font-reano-semibold">Select Room Types</Text>
                                            {Array.from({ length: Math.ceil(roomTypes.length / 3) }, (_, i) =>
                                                roomTypes.slice(i * 3, i * 3 + 3)
                                            ).map((row, rowIndex) => (
                                                <View key={rowIndex} className="flex-row gap-[4px]">
                                                    {row.map((roomType) => {
                                                        const isSelected = roomTypeIds.includes(roomType.id);
                                                        return (
                                                            <Pressable
                                                                key={roomType.id}
                                                                onPress={() => isSelected
                                                                    ? selectRoomTypes(roomTypeIds.filter((id) => id !== roomType.id))
                                                                    : selectRoomTypes([...roomTypeIds, roomType.id])
                                                                }
                                                                className={`flex-1 h-[36px] px-4 rounded-full border-2 items-center justify-center ${isSelected ? 'bg-reano-main-100 border-reano-main-100' : 'bg-white border-neutral-900'}`}
                                                            >
                                                                <Text className={`text-[12px] text-center font-reano-medium ${isSelected ? 'text-white' : 'text-neutral-900'}`}>
                                                                    {roomType.name}
                                                                </Text>
                                                            </Pressable>
                                                        );
                                                    })}
                                                </View>
                                            ))}
                                        </View>
                                    )
                                }
                                <View>
                                    <Text className="mb-2 w-full font-reano-semibold">Add Images</Text>
                                    <Grid className="gap-4" _extra={{ className: 'grid-cols-3 aspect-square' }}>
                                        <GridItem _extra={{ className: 'col-span-1' }}>
                                            <Pressable
                                                onPress={async () => {
                                                    setIsPicking(true);
                                                    const pickedImages = await pickImageHandler(LIMIT_IMAGES - images.length);
                                                    if (pickedImages) {
                                                        setImages([...images, ...pickedImages]);
                                                    }
                                                    setIsPicking(false);
                                                }}
                                            >
                                                {({ pressed }) => (
                                                    <View
                                                        style={{
                                                            aspectRatio: 1,
                                                            width: "100%",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            borderWidth: pressed ? 0 : 2,
                                                            borderStyle: "dashed",
                                                            borderRadius: 8,
                                                            borderColor: reanoColors.main[100],
                                                            backgroundColor: pressed ? reanoColors.main[0] : "transparent",
                                                            ...(pressed && reanoShadows.default),
                                                        }}
                                                    >
                                                        <AntDesign name="plus" size={24} color="#cc5d28" />
                                                    </View>
                                                )}
                                            </Pressable>
                                        </GridItem>
                                        {isPicking ? (
                                            <View className='justify-center items-center'>
                                                <Spinner size="large" color="grey" />
                                                <Text className="text-center mt-2">Loading images...</Text>
                                            </View>
                                        ) : (
                                            images.map((imageItem, index) => (
                                                <GridItem key={index} _extra={{ className: 'col-span-1 aspect-square' }}>
                                                    <View className="relative w-full aspect-square rounded-lg ">
                                                        <Pressable
                                                            className='rounded-full bg-black absolute -top-3 -right-3 z-10'
                                                            onPress={() => removeImage(imageItem.id)} >
                                                            <Entypo name="cross" size={25} color="white" />
                                                        </Pressable>
                                                        <Image
                                                            source={{ uri: imageItem.file.uri }}
                                                            style={{ width: '100%', height: '100%' }}
                                                            resizeMode="cover"
                                                        />
                                                    </View>
                                                </GridItem>
                                            ))
                                        )}
                                    </Grid>
                                </View>
                                <PrimaryButton
                                    className={`mt-10 mb-20 ${(roomTypeIds.length > 0 && images.length > 0 && !isPicking) ? '' : 'bg-gray-300'}`}
                                    disabled={(currentSelectedRoomType && images.length > 0 && !isPicking) || (roomTypeIds.length > 0 && images.length > 0 && !isPicking) ? false : true}
                                    onPress={async () => {
                                        sheetRef.current?.close();
                                        currentSelectedRoomType && selectRoomTypes([currentSelectedRoomType.id]);

                                        const imageNum = images.length;

                                        const imageWidth =
                                            imageNum === 1
                                                ? 250
                                                : imageNum === 2
                                                    ? 200
                                                    : imageNum === 3
                                                        ? 200
                                                        : imageNum === 4
                                                            ? 180
                                                            : imageNum === 5
                                                                ? 170
                                                                : 100;

                                        const imageRotationList =
                                            imageNum === 1
                                                ? [-0.2]
                                                : imageNum === 2
                                                    ? [-0.25, -1]
                                                    : imageNum === 3
                                                        ? [-0.15, 0.1, 0.2]
                                                        : imageNum === 4
                                                            ? [-0.15, 0.11, 0.2, -0.15]
                                                            : imageNum === 5
                                                                ? [-0.15, 0.11, 0.2, -0.15, 0]
                                                                : [0];

                                        const imageXList =
                                            imageNum === 1
                                                ? [50]
                                                : imageNum === 2
                                                    ? [10, 160]
                                                    : imageNum === 3
                                                        ? [0, 168, 140]
                                                        : imageNum === 4
                                                            ? [200, 170, 140, 0]
                                                            : imageNum === 5
                                                                ? [17, 170, 140, 190, 30]
                                                                : [0];

                                        const imageYList =
                                            imageNum === 1
                                                ? [130]
                                                : imageNum === 2
                                                    ? [70, 270]
                                                    : imageNum === 3
                                                        ? [150, 270, 40]
                                                        : imageNum === 4
                                                            ? [200, 270, 90, 150]
                                                            : imageNum === 5
                                                                ? [300, 230, 70, 0, 120]
                                                                : [0];

                                        const imageUris = images.map((img) => img.file.uri);
                                        const imageHeightList = await getHeightsForWidth(
                                            imageUris,
                                            imageWidth,
                                        );

                                        const imageMetas = imageHeightList.map((height, index) => ({
                                            height,
                                            width: imageWidth,
                                            rotation: imageRotationList[index] || 0,
                                            x: imageXList[index] || 0,
                                            y: imageYList[index] || 0,
                                            zIndex: index,
                                            id: images[index].id,
                                        }));

                                        setImages(imageMetas.map((meta, index) => ({
                                            id: images[index].id || `local-${index}`,
                                            file: {
                                                uri: images[index].file.uri,
                                                name: images[index].file.name,
                                                type: images[index].file.type,
                                            },
                                            width: meta.width,
                                            height: meta.height,
                                            rotation: meta.rotation,
                                            x: meta.x,
                                            y: meta.y,
                                            zIndex: meta.zIndex,
                                        })));

                                        addDraftStyleBoard({
                                            id: `draft-${Date.now()}`,
                                            title: "",
                                            description: "",
                                            colors: [],
                                            images: imageMetas.map((meta, index) => ({
                                                id: images[index].id || `local-${index}`,
                                                file: {
                                                    uri: images[index].file.uri,
                                                    name: images[index].file.name,
                                                    type: images[index].file.type,
                                                },
                                                width: meta.width,
                                                height: meta.height,
                                                rotation: meta.rotation,
                                                x: meta.x,
                                                y: meta.y,
                                                zIndex: meta.zIndex,
                                            })) as localImage[],
                                            keywords: [],
                                            roomTypes: [],
                                        });

                                        router.push({
                                            pathname: "/styleBoard",
                                            params: {
                                                isNew: "true",
                                            }
                                        });
                                    }}>
                                    Go to Editor
                                </PrimaryButton>
                            </BottomSheetScrollView>
                        )
                    }
                </BottomSheetView>
            </GorhomBottomSheet >
        </>
    );
};

export default StyleBoardNewBottomSheet;