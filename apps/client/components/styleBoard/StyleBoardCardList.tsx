import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

import { Card } from "@/components/ui/card";
import { Image } from "@/components/ui/image";
import { Spinner } from "@/components/ui/spinner";
import Entypo from '@expo/vector-icons/Entypo';
import AntDesign from "@expo/vector-icons/AntDesign";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import { useRoomTypeStore } from "@/store/roomTypeStore";

type StyleBoard = {
    id: string;
    userId: string;
    title: string;
    description: string;
    font: string;
    screenshotPath: string | null;
    createdAt: string;
    updatedAt: string;
};

type StyleBoardListProps = {
    route: any;
    navigation: any;
    styleBoards: StyleBoard[] | null;
    isPending?: boolean;
    error?: Error | null;
    showAddNewButton?: boolean;
};

const StyleBoardCardList = ({ styleBoards, isPending, error, showAddNewButton, navigation }: StyleBoardListProps) => {
    const { openBottomSheet, resetCreateVb } = useStyleBoardStore();
    const router = useRouter();
    if (isPending || !styleBoards) {
        return (
            <View className="flex-1 justify-center items-center">
                <Spinner size="large" color="grey" />
            </View>
        );
    }

    if (error) {
        return (
            <View className="flex-1 justify-center items-center">
                <Text className="text-red-500 font-bold text-2xl">Failed to load Vision Boards</Text>
            </View>);
    }

    return (
        <ScrollView>
            <View className={`flex-row flex-wrap`}>
                {
                    showAddNewButton && (
                        <TouchableOpacity
                            className="w-1/2"
                            onPress={() => {
                                resetCreateVb();
                                openBottomSheet()
                            }}
                        >
                            <Card className="p-5 rounded-lg bg-transparent">
                                <View className="w-full h-48 flex items-center justify-center border-2 border-gray-500 border-dashed rounded-lg">
                                    <AntDesign name="plus" size={24} color="#6B7280" />
                                    <Text className="text-gray-500 mt-2 text-center">Create Style Board</Text>
                                </View>
                            </Card>
                        </TouchableOpacity>
                    )
                }
                {
                    styleBoards.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            className="w-1/2"
                            onPress={() => {
                                router.push({
                                    pathname: "/styleBoard/StyleBoardDetails",
                                    params: {
                                        id: item.id,
                                    }
                                });
                            }}
                        >
                            <Card className="p-5 rounded-lg bg-transparent">
                                {
                                    item.screenshotPath ? (
                                        <Image
                                            source={{ uri: item.screenshotPath }}
                                            alt={item.title}
                                            className="w-full h-48 mb-4 rounded-lg"
                                        />
                                    ) : (
                                        <View className="w-full h-48 mb-4 rounded-lg bg-gray-200 flex items-center justify-center">
                                            <Entypo name="image" size={48} color="gray" />
                                        </View>
                                    )
                                }
                                <Text className="text-center capitalize font-bold">{item.title}</Text>
                            </Card>
                        </TouchableOpacity>
                    ))}
            </View>
        </ScrollView>
    );
}

export default StyleBoardCardList;