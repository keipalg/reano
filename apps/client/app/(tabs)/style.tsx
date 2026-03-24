import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useEffect, useState } from "react";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';

import StyleBoardNewBottomSheet from '@/components/styleBoard/StyleBoardNewBottomSheet';
import StyleBoardCardList from '@/components/styleBoard/StyleBoardCardList';
import StyleBoardTopTab from '@/components/styleBoard/StyleBoardTopTab';
import { useStyleBoardStore } from '@/store/styleBoardStore';
import useFetchStyleBoard from '@/hooks/styleBoard/useFetchStyleBoard';
import { useRoomTypeStore } from '@/store/roomTypeStore';
import { STYLEBOARD_TEMPLATE } from '@/constants/styleboardTemplate';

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

    useEffect(() => {
        const fetchStyleBoards = async () => {
            if (fetchedStyleBoards) {
                setStyleBoards(fetchedStyleBoards);
            }
        };
        fetchStyleBoards();
    }, [fetchedStyleBoards]);

    return (
        <>
            <SafeAreaView
                className="flex-1 px-8 py-1.5 bg-white"
                edges={["top", "left", "right"]}
            >
                <Tab.Navigator
                    tabBar={(props) => <StyleBoardTopTab {...props} />}
                >
                    <Tab.Screen name="Explore Styles">
                        {(props) => (
                            <StyleBoardCardList
                                {...props}
                                styleBoards={STYLEBOARD_TEMPLATE}
                                isPending={isLoading}
                                error={error}
                                title="Visualize your style"
                                subTitle="Discover design styles that match your taste and vision."
                            />
                        )}
                    </Tab.Screen>
                    <Tab.Screen name="My Boards">
                        {
                            (props) =>
                                <StyleBoardCardList
                                    {...props}
                                    styleBoards={styleBoards}
                                    isPending={isLoading}
                                    error={error}
                                    showAddNewButton={true}
                                    title='My Style Boards'
                                    subTitle='View, edit, or continue design your ideas.'
                                />
                        }
                    </Tab.Screen>
                </Tab.Navigator>
            </SafeAreaView>
            <StyleBoardNewBottomSheet />
        </>
    );
}