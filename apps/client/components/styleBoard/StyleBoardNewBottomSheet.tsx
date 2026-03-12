import { Image, Pressable, ScrollView, View } from 'react-native';
import Entypo from '@expo/vector-icons/Entypo';
import { Text } from 'react-native';
import { BottomSheetDragIndicator } from '../ui/bottomsheet';
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import { useStyleBoardStore } from '@/store/styleBoardStore';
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


const StyleBoardNewBottomSheet = () => {
    const router = useRouter();
    const sheetRef = useRef<GorhomBottomSheet>(null);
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
                snapPoints={["80%"]}
                index={isNewStyleBoardBottomSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={false}
                enablePanDownToClose={true}
                backgroundStyle={{
                    borderTopLeftRadius: 30,
                    borderTopRightRadius: 30,
                }}
                onClose={() => {
                    closeBottomSheet();
                }}
            >
                <View className="py-8">
                    <Text className='text-2xl font-bold mb-5 px-8'>Create New Style Board</Text>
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
                            <ScrollView className="h-full px-8">
                                <View className='flex-row flex-wrap gap-3 mb-5'>
                                    <Text className="mb-2 w-full font-semibold">Select Room Types</Text>
                                    {
                                        roomTypes.map((roomType) => (
                                            <LabeledCheckBox
                                                key={roomType.id}
                                                label={roomType.name}
                                                value={roomTypeIds.includes(roomType.id)}
                                                onValueChange={(checked: boolean) => {
                                                    if (checked) {
                                                        selectRoomTypes([...roomTypeIds, roomType.id]);
                                                    } else {
                                                        const newRoomTypeIds = roomTypeIds.filter((id) => id !== roomType.id);
                                                        selectRoomTypes(newRoomTypeIds);
                                                    }
                                                }}
                                            />
                                        )
                                        )
                                    }
                                </View>
                                <View>
                                    <Text className="mb-2 w-full font-semibold">Add Images</Text>
                                    <Grid className="gap-4" _extra={{ className: 'grid-cols-3 aspect-square' }}>
                                        <GridItem _extra={{ className: 'col-span-1' }}>
                                            <Pressable
                                                onPress={async () => {
                                                    setIsPicking(true);
                                                    const pickedImages = await pickImageHandler(3 - images.length);
                                                    if (pickedImages) {
                                                        setImages([...images, ...pickedImages]);
                                                    }
                                                    setIsPicking(false);
                                                }}
                                                className="w-full aspect-square border-2 border-gray-300 border-dashed rounded-lg flex items-center justify-center"
                                            >
                                                <AntDesign name="plus" size={24} color="#d1d5db" />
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
                                    disabled={(roomTypeIds.length > 0 && images.length > 0 && !isPicking) ? false : true}
                                    onPress={() => {
                                        sheetRef.current?.close();
                                        addDraftStyleBoard(
                                            {
                                                id: `draft-${Date.now()}`,
                                                title: "",
                                                description: "",
                                                colors: [],
                                                images: images,
                                                keywords: [],
                                                roomTypes: [],
                                            }
                                        );
                                        router.push({
                                            pathname: "/styleBoard",
                                            params: {
                                                isNew: "true",
                                            }
                                        });
                                    }}>
                                    Go to Editor
                                </PrimaryButton>
                            </ScrollView>
                        )
                    }
                </View>
            </GorhomBottomSheet >
        </>
    );
};

export default StyleBoardNewBottomSheet;