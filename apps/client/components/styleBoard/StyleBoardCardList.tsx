import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

import { Card } from "@/components/ui/card";
import { Image } from "@/components/ui/image";
import { Spinner } from "@/components/ui/spinner";
import Entypo from '@expo/vector-icons/Entypo';
import AntDesign from "@expo/vector-icons/AntDesign";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import { Grid, GridItem } from "../ui/grid";

type StyleBoard = {
    id: string
    title: string
    screenshotPath?: string | null
    screenshot?: {
        uri: string;
        name: string;
        type: string;
    } | null
};

type StyleBoardListProps = {
    route: any;
    navigation: any;
    styleBoards: StyleBoard[] | null;
    isPending?: boolean;
    error?: Error | null;
    showAddNewButton?: boolean;
    title: string;
    subTitle: string;
};

type GridEntry =
    | { type: "create" }
    | { type: "board"; item: StyleBoard };

const StyleBoardCardList = ({ styleBoards, isPending, error, showAddNewButton = false, title, subTitle }: StyleBoardListProps) => {
    const { openBottomSheet, resetCreateVb } = useStyleBoardStore();
    const router = useRouter();

    if (isPending || !styleBoards) {
        return (
            <View className="flex-1 justify-center items-center bg-white">
                <Spinner size="large" color="grey" />
            </View>
        );
    }

    if (error) {
        return (
            <View className="flex-1 justify-center items-center bg-white">
                <Text className="text-red-500 font-heading text-2xl">Failed to load Vision Boards</Text>
            </View>);
    }

    const gridEntries: GridEntry[] = showAddNewButton
        ? [{ type: "create" }, ...styleBoards.map((item): GridEntry => ({ type: "board", item }))]
        : styleBoards.map((item): GridEntry => ({ type: "board", item }));

    return (
        <ScrollView className="bg-white">
            <Text className="px-4 text-2xl font-heading mb-2 mt-5">{title}</Text>
            <Text className="px-4 text-gray-500 mb-2">{subTitle}</Text>
            <Grid _extra={{ className: 'grid-cols-2' }} gap={0} padding={0}>
                {gridEntries.map((entry) => {
                    if (entry.type === "create") {
                        return (
                            <GridItem key="create-style-board" _extra={{ className: "col-span-1" }}>
                                <TouchableOpacity
                                    onPress={() => {
                                        resetCreateVb();
                                        openBottomSheet();
                                    }}
                                >
                                    <Card className="rounded-lg bg-transparent">
                                        <View className="w-full h-48 flex items-center justify-center border-2 border-reano-main-100 border-dashed rounded-lg">
                                            <AntDesign name="plus" size={32} color="#cc5d28" />
                                            <Text className="text-lg font-reano-semibold text-reano-main-100 mt-2 text-center">Create</Text>
                                            <Text className="text-lg font-reano-semibold text-reano-main-100 text-center">Style Board</Text>
                                        </View>
                                    </Card>
                                </TouchableOpacity>
                            </GridItem>
                        );
                    }

                    const { item } = entry;
                    return (
                        <GridItem key={item.id} _extra={{ className: "col-span-1" }} >
                            <TouchableOpacity
                                onPress={() => {
                                    router.push({
                                        pathname: "/styleBoard/StyleBoardDetails",
                                        params: {
                                            id: item.id,
                                            preset: showAddNewButton ? "false" : "true",
                                        },
                                    });
                                }}
                            >
                                <Card className="rounded-lg bg-transparent">
                                    {
                                        item.screenshotPath ? (
                                            <Image
                                                source={{ uri: item.screenshotPath }}
                                                alt={item.title}
                                                className="w-full h-48 mb-4 rounded-lg border-2 border-gray-100"
                                            />
                                        ) : item.screenshot ? (
                                            <Image
                                                source={{ uri: item.screenshot.uri }}
                                                alt={item.title}
                                                className="w-full h-48 mb-4 rounded-lg border-2 border-gray-100"
                                            />
                                        ) : (
                                            <View className="w-full h-48 mb-4 rounded-lg bg-gray-200 flex items-center justify-center">
                                                <Entypo name="image" size={48} color="gray" />
                                            </View>
                                        )
                                    }
                                    <Text className="text-center font-heading capitalize">{item.title}</Text>
                                </Card>
                            </TouchableOpacity>
                        </GridItem>
                    );
                })}
            </Grid>
        </ScrollView >
    );
}

export default StyleBoardCardList;