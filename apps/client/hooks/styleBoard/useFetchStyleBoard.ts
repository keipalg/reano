import { useAuthStore } from "@/store/authStore";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

const useFetchStyleBoard = () => {
    const token = useAuthStore((state) => state.token);
    const setStyleBoards = useStyleBoardStore((state) => state.setStyleBoards);

    const { data, isLoading, error } = useQuery({
        queryKey: ["visionboard"],
        queryFn: async () => {
            if (!token) throw new Error("No auth token found");

            const client = createClient(token);
            const res = await client.api.visionboard.$get();

            if (!res.ok) throw new Error("Failed to fetch vision boards");

            return res.json();
        },
    });

    useEffect(() => {
        if (data?.visionBoards) {
            setStyleBoards(data.visionBoards);
        }
    }, [data, setStyleBoards]);

    return {
        visionBoards: data?.visionBoards || [],
        isLoading,
        error,
    };
};

export default useFetchStyleBoard;
