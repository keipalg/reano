import { useAuthStore } from "@/store/authStore";
import { useStyleBoardStore } from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useState } from "react";

type FetchStyleBoardByIdInput = {
    id: string;
};

const useFetchStyleBoardById = () => {
    const token = useAuthStore((state) => state.token);
    const setRemoteVbDetail = useStyleBoardStore(
        (state) => state.setRemoteVbDetail,
    );

    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const fetchStyleBoard = async ({ id }: FetchStyleBoardByIdInput) => {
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
