import BackButton from "@/components/common/button/BackButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import ColorPaletteRow from "@/components/styleBoard/ColorPaletteRow";
import StyleBoardDetailBottomSheet from "@/components/styleBoard/StyleBoardDetailBottomSheet";
import { VStack } from "@/components/ui/vstack";
import { STYLEBOARD_TEMPLATE } from "@/constants/styleboardTemplate";
import useFetchStyleBoardById from "@/hooks/styleBoard/useFetchStyleBoardById";
import { useRoomTypeStore } from "@/store/roomTypeStore";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import { Entypo } from "@expo/vector-icons";
import { router, Stack, useFocusEffect } from "expo-router";
import { useSearchParams } from "expo-router/build/hooks";
import { useCallback } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const options = {
    headerShown: false,
};

const StyleBoardDetails = () => {
    const params = useSearchParams();
    const id = params.get("id");
    const preset = params.get("preset");

    const styleBoard =
        preset === "false"
            ? useStyleBoardStore((state) => state.styleBoards)?.find(
                  (sb) => sb.id === id,
              )
            : null;
    const presetStyleBoard =
        preset === "true"
            ? STYLEBOARD_TEMPLATE.find((sb) => sb.id === id)
            : null;
    const currentSelectedRoomType = useRoomTypeStore(
        (state) => state.selectedRoomType,
    );
    const remoteVbDetail = useStyleBoardStore((state) => state.remoteVbDetail);
    const { fetchStyleBoard } = useFetchStyleBoardById();

    useFocusEffect(
        useCallback(() => {
            if (id && preset === "false") {
                fetchStyleBoard({ id });
            }
        }, [id, preset]),
    );

    if (!id) {
        return (
            <View className="flex-1 justify-center items-center">
                <Text className="text-red-500 font-heading text-2xl">
                    No Style Board ID Provided
                </Text>
            </View>
        );
    }

    return (
        <SafeAreaView
            className="flex-1 bg-white"
            edges={["top", "left", "right"]}
        >
            <Stack.Screen options={{ headerShown: false }} />
            <BackButton />

            {styleBoard ? (
                <>
                    <ScrollView
                        className="flex-1 w-full px-8"
                        contentContainerStyle={{ paddingBottom: 200 }}
                    >
                        <View>
                            <Text className="mt-6 mb-4 text-2xl text-center font-bold px-14 font-heading">
                                {styleBoard.title}
                            </Text>
                            {styleBoard.screenshotPath ? (
                                <Image
                                    source={{ uri: styleBoard.screenshotPath }}
                                    className="w-full h-[360px] rounded-lg overflow-hidden mt-4"
                                    resizeMode="contain"
                                />
                            ) : (
                                <View className="w-full h-52 mb-4 rounded-lg flex items-center justify-center">
                                    <Entypo
                                        name="image"
                                        size={48}
                                        color="gray"
                                    />
                                </View>
                            )}
                        </View>
                        {remoteVbDetail?.id === id &&
                            remoteVbDetail.colors.length > 0 && (
                                <ColorPaletteRow
                                    colors={remoteVbDetail.colors}
                                />
                            )}
                        <VStack className="gap-3">
                            {!currentSelectedRoomType &&
                                styleBoard.roomTypes.length > 0 && (
                                    <View className="flex-row flex-wrap mt-6 gap-3">
                                        {styleBoard.roomTypes.map(
                                            (roomType) => (
                                                <View
                                                    key={roomType.id}
                                                    className="py-3 px-5 border rounded-full justify-center items-center bg-black"
                                                >
                                                    <Text className="text-white font-body">
                                                        {roomType.name}
                                                    </Text>
                                                </View>
                                            ),
                                        )}
                                    </View>
                                )}
                        </VStack>
                    </ScrollView>
                    <StyleBoardDetailBottomSheet styleboard={styleBoard} />
                </>
            ) : presetStyleBoard ? (
                <ScrollView
                    className="flex-1 w-full px-8"
                    contentContainerStyle={{ paddingBottom: 32 }}
                >
                    <Text className="mt-6 mb-4 text-2xl text-center font-bold px-14 font-heading">
                        {presetStyleBoard.title}
                    </Text>
                    <View>
                        {presetStyleBoard.screenshot ? (
                            <Image
                                source={{
                                    uri: presetStyleBoard.screenshot.uri,
                                }}
                                className="w-full h-[360px] rounded-lg overflow-hidden mt-4"
                                resizeMode="cover"
                            />
                        ) : (
                            <View className="w-full h-[360px] mb-4 rounded-lg flex items-center justify-center">
                                <Entypo name="image" size={48} color="gray" />
                            </View>
                        )}
                    </View>
                    <View className="my-2">
                        <Text className="mt-4 text-reano-body-secondary-regular font-body">
                            {presetStyleBoard.description}
                        </Text>
                        <Text className="text-base font-reano-medium mt-4">
                            Key Characteristics
                        </Text>
                        {presetStyleBoard.characters.map((character, index) => (
                            <View
                                key={index}
                                className="flex-row flex-wrap items-center mt-2 gap-3"
                            >
                                <ReanoIcon
                                    name="check"
                                    size={16}
                                    color="black"
                                />
                                <Text className="text-sm font-body">
                                    {character}
                                </Text>
                            </View>
                        ))}
                    </View>
                    <PrimaryButton
                        className="mt-4 mb-6"
                        onPress={() => {
                            router.push({
                                pathname: "/styleBoard",
                                params: {
                                    presetId: presetStyleBoard.id,
                                },
                            });
                        }}
                    >
                        Choose this Style
                    </PrimaryButton>
                </ScrollView>
            ) : (
                <View className="flex-1 justify-center items-center">
                    <Text className="text-red-500 font-heading text-2xl">
                        Style Board Not Found
                    </Text>
                </View>
            )}
        </SafeAreaView>
    );
};

export default StyleBoardDetails;
