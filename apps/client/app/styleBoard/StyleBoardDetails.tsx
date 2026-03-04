import StyleBoardDetailBottomSheet from "@/components/styleBoard/StyleBoardDetailBottomSheet";
import { VStack } from "@/components/ui/vstack";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import { Entypo } from "@expo/vector-icons"
import { router, Stack } from "expo-router"
import { useSearchParams } from "expo-router/build/hooks";
import { Image, Pressable, ScrollView, Text } from "react-native"
import { View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context";

export const options = {
    headerShown: false,
};

const StyleBoardDetails = () => {
    const { resetCreateVb } = useStyleBoardStore();
    const params = useSearchParams();
    const id = params.get("id");
    const styleBoard = useStyleBoardStore((state) => state.styleBoards)?.find(sb => sb.id === id);

    if (!id) {
        return (
            <View className="flex-1 justify-center items-center">
                <Text className="text-red-500 font-bold text-2xl">No Style Board ID Provided</Text>
            </View>
        );
    }

    return (
        <View className="flex-1">
            <Stack.Screen
                options={{
                    headerShown: false,
                }}
            />
            <SafeAreaView className="absolute z-50">
                <Pressable
                    onPress={() => {
                        resetCreateVb();
                        router.back()
                    }
                    }
                    className="p-2 rounded-full bg-white m-4">
                    <Entypo name="chevron-left" size={24} color="black" />
                </Pressable>
            </SafeAreaView>

            {styleBoard ? (<>
                <ScrollView className="w-full px-5">
                    <SafeAreaView className="bg-gray-200" >
                        {styleBoard.screenshotPath ? (
                            <Image
                                source={{ uri: styleBoard.screenshotPath }}
                                className="w-full h-96"
                                style={{ width: "100%", height: 500 }}
                                resizeMode="contain"
                            />
                        ) : (
                            <View className="w-full h-96 mb-4 rounded-lg bg-gray-200 flex items-center justify-center">
                                <Entypo name="image" size={48} color="gray" />
                            </View>
                        )}
                    </SafeAreaView>
                    <VStack className="gap-3">
                        <Text className="font-bold text-xl mt-4">{styleBoard.title}</Text>
                        {styleBoard.description && <Text className="text-gray-700 mt-2">{styleBoard.description}</Text>}
                        {
                            styleBoard.roomTypes.length > 0 && (
                                <View className="flex-row flex-wrap mt-2 gap-3">
                                    {styleBoard.roomTypes.map((roomType) => (
                                        <View key={roomType.id} className="py-3 px-5 border rounded-full justify-center items-center bg-black">
                                            <Text className="text-white">{roomType.name}</Text>
                                        </View>
                                    ))}
                                </View>
                            )
                        }
                    </VStack>
                </ScrollView>
                <StyleBoardDetailBottomSheet styleboard={styleBoard} />
            </>) : (

                <View className="flex-1 justify-center items-center">
                    <Text className="text-red-500 font-bold text-2xl">Style Board Not Found</Text>
                </View>
            )}
        </View>
    )
}

export default StyleBoardDetails