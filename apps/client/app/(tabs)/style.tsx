import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useEffect, useState } from "react";
import createClient from "@/utils/honoClient";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';

import StyleBoardNewBottomSheet from '@/components/styleBoard/StyleBoardNewBottomSheet';
import StyleBoardCardList from '@/components/styleBoard/StyleBoardCardList';
import StyleBoardTopTab from '@/components/styleBoard/StyleBoardTopTab';
import { useStyleBoardStore } from '@/store/styleBoardStore';
import useFetchStyleBoard from '@/hooks/styleBoard/useFetchStyleBoard';
import { useRoomTypeStore } from '@/store/roomTypeStore';

const Tab = createMaterialTopTabNavigator();

export default function Style() {
    const { styleBoards, setStyleBoards } = useStyleBoardStore();
    const {
        visionBoards: fetchedStyleBoards,
        isLoading,
        error,
    } = useFetchStyleBoard();

    const navigation = useNavigation();
    const clearRoomType = useRoomTypeStore((state) => state.clearRoomType);

    // Clear the home-screen room type context when the user taps the tab bar directly.
    // tabPress only fires on direct tab navigation, not on router.push("/(tabs)/style"),
    // so the room type set by RoomTypeGrid is preserved for that session.
    useEffect(() => {
        const unsubscribe = navigation.addListener('tabPress' as any, () => {
            clearRoomType();
        });
        return unsubscribe;
    }, [navigation, clearRoomType]);
    /* const fetchStyles = async () => {
        if (!token) {
            throw new Error("No auth token found");
        }
        const client = createClient(token);
        const res = await client.api.visionboard.$get();
        if (!res.ok) {
            throw new Error("Failed to fetch visionboards");
        }
        const body = await res.json();
        return body;
    }

    const {
        mutate: handleFetchStyles,
        isPending,
        error,
    } = useMutation({
        mutationKey: ["visionboard"],
        mutationFn: fetchStyles,
        onSuccess: async (data) => {
            setStyleBoards(data.visionBoards);
        },
    });

    useEffect(() => {
        handleFetchStyles();
    }, []); */

    /* useEffect(() => {
        if (fetchedStyleBoards) {
            setStyleBoards(fetchedStyleBoards);
        }
    }, [fetchedStyleBoards]); */

    return (
        <>
            <SafeAreaView className="flex-1 px-5" edges={["top", "left", "right"]}>
                <Tab.Navigator tabBar={props => <StyleBoardTopTab {...props} />}>
                    <Tab.Screen name="Explore Style">
                        {
                            (props) =>
                                /* TODO: Implement preset style boards later */
                                <StyleBoardCardList
                                    {...props}
                                    styleBoards={styleBoards} // TEMP: Show user's style boards in Explore tab for now
                                    isPending={isLoading}
                                    error={error}
                                />
                        }
                    </Tab.Screen>
                    <Tab.Screen name="My Style">
                        {
                            (props) =>
                                <StyleBoardCardList
                                    {...props}
                                    styleBoards={styleBoards}
                                    isPending={isLoading}
                                    error={error}
                                    showAddNewButton={true}
                                />
                        }
                    </Tab.Screen>
                </Tab.Navigator>
            </SafeAreaView>
            <StyleBoardNewBottomSheet />
        </>
    );
}