import { View, Text, ScrollView, Pressable } from "react-native";
import { reanoColors } from "@/constants/colors";
import { reanoShadows } from "@/constants/borders";
import { useRouter } from "expo-router";

import { Card } from "@/components/ui/card";
import { Image } from "@/components/ui/image";
import { Spinner } from "@/components/ui/spinner";
import Entypo from "@expo/vector-icons/Entypo";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import { Grid, GridItem } from "../ui/grid";

type StyleBoard = {
    id: string;
    title: string;
    screenshotPath?: string | null;
    screenshot?: {
        uri: string;
        name: string;
        type: string;
    } | null;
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

type GridEntry = { type: "create" } | { type: "board"; item: StyleBoard };

const StyleBoardCardList = ({
    styleBoards,
    isPending,
    error,
    showAddNewButton = false,
    title,
    subTitle,
}: StyleBoardListProps) => {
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
                <Text className="text-red-500 font-heading text-2xl">
                    Failed to load Vision Boards
                </Text>
            </View>);
    }

    const gridEntries: GridEntry[] = showAddNewButton
        ? [
              { type: "create" },
              ...styleBoards.map(
                  (item): GridEntry => ({ type: "board", item }),
              ),
          ]
        : styleBoards.map((item): GridEntry => ({ type: "board", item }));

    return (
        <ScrollView className="bg-white" showsVerticalScrollIndicator={false}>
            <Text className="text-2xl font-heading mb-2 mt-4">{title}</Text>
            <Text className="text-reano-body-secondary-regular font-body mb-4">
                {subTitle}
            </Text>
            <Grid _extra={{ className: "grid-cols-2" }} gap={8} padding={2}>
                {gridEntries.map((entry) => {
                    if (entry.type === "create") {
                        return (
                            <GridItem
                                key="create-style-board"
                                _extra={{ className: "col-span-1" }}
                            >
                                <Pressable
                                    onPress={() => {
                                        resetCreateVb();
                                        openBottomSheet();
                                    }}
                                >
                                    {({ pressed }) => (
                                        <Card className="rounded-lg bg-transparent p-0">
                                            <View
                                                style={{
                                                    width: "100%",
                                                    height: 180,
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
                                                <ReanoIcon
                                                    name="plus-active"
                                                    size={32}
                                                />
                                                <Text className="text-reano-body-primary text-reano-main-100 pt-1 text-center">
                                                    Create
                                                </Text>
                                                <Text className="text-reano-body-primary text-reano-main-100  text-center mb-1">
                                                    Style Board
                                                </Text>
                                            </View>
                                        </Card>
                                    )}
                                </Pressable>
                            </GridItem>
                        );
                    }

                    const { item } = entry;
                    return (
                        <GridItem
                            key={item.id}
                            _extra={{ className: "col-span-1" }}
                        >
                            <Pressable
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
                                <Card className="rounded-xl bg-transparent p-0">
                                    {
                                        item.screenshotPath ? (
                                            <Image
                                                source={{ uri: item.screenshotPath }}
                                                alt={item.title}
                                                className="w-full h-[180px] rounded-xl border-2 border-gray-100"
                                            />
                                        ) : item.screenshot ? (
                                            <Image
                                                source={{ uri: item.screenshot.uri }}
                                                alt={item.title}
                                                className="w-full h-[172px] rounded-xl border-2 border-gray-100"
                                            />
                                        ) : (
                                            <View className="w-full h-[180px] rounded-xl bg-gray-200 flex items-center justify-center">
                                                <Entypo name="image" size={48} color="gray" />
                                            </View>
                                        )
                                    }
                                    <Text className="text-center text-reano-body-secondary-medium   capitalize pt-1 pb-1">
                                        {item.title}
                                    </Text>
                                </Card>
                            </Pressable>
                        </GridItem>
                    );
                })}
            </Grid>
        </ScrollView >
    );
}

export default StyleBoardCardList;