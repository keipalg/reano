/* import { useAuthStore } from "@/store/authStore";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

type FetchStyleBoardByIdInput = {
    id: string;
    enabled: boolean;
};
const useFetchStyleBoardById = ({ id, enabled }: FetchStyleBoardByIdInput) => {
    const token = useAuthStore((state) => state.token);
    const setRemoteVbDetail = useStyleBoardStore(
        (state) => state.setRemoteVbDetail,
    );

    const { data, isLoading, error } = useQuery({
        queryKey: ["visionboard", id],
        enabled: enabled && !!token,
        queryFn: async ({ queryKey }) => {
            const [, boardId] = queryKey;

            if (!token) throw new Error("No auth token found");

            const client = createClient(token);
            const res = await client.api.visionboard[id].$get();

            if (!res.ok) {
                throw new Error("Failed to fetch vision board");
            }

            return res.json();
        },
    });

    useEffect(() => {
        if (data?.visionBoard) {
            setRemoteVbDetail(data.visionBoard);
        }
    }, [data, setRemoteVbDetail]);

    return {
        visionBoard: data?.visionBoard || null,
        isLoading,
        error,
    };
};

export default useFetchStyleBoardById;
 */

import { useAuthStore } from "@/store/authStore";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useState } from "react";

type FetchStyleBoardByIdInput = {
    id: string;
};

const useFetchStyleBoardById = ({ id }: FetchStyleBoardByIdInput) => {
    const token = useAuthStore((state) => state.token);
    const setRemoteVbDetail = useStyleBoardStore(
        (state) => state.setRemoteVbDetail,
    );

    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const fetchStyleBoard = async () => {
        if (!token) {
            const err = new Error("No auth token found");
            setError(err);
            return null;
        }

        setIsPending(true);
        setError(null);

        try {
            const client = createClient(token);
            const res = await client.api.visionboard[id].$get();

            if (!res.ok) throw new Error("Failed to fetch vision board");

            const data = await res.json();
            if (data?.visionBoard) {
                setRemoteVbDetail(data.visionBoard);
            }

            return data?.visionBoard || null;
        } catch (err: any) {
            setError(err);
            return null;
        } finally {
            setIsPending(false);
        }
    };

    return { fetchStyleBoard, isPending, error };
};

export default useFetchStyleBoardById;
