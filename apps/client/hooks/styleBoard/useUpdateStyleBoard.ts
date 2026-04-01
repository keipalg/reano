import { useAuthStore } from "@/store/authStore";
import {
    draftVb,
    localImage,
    remoteImage,
    remoteVb,
    useStyleBoardStore,
} from "@/store/styleBoardStore";
import createClient from "@/utils/honoClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UpdatedVbInput } from "../../../server/src/features/visionboard/vbValidation";

const useUpdateStyleBoard = () => {
    const token = useAuthStore((state) => state.token);
    const queryClient = useQueryClient();
    const { draftStyleBoards, currentStyleBoardIndex, remoteVbDetail } =
        useStyleBoardStore();

    const setRemoteVbDetail = useStyleBoardStore((state) => state.setRemoteVbDetail);

    const {
        mutateAsync: updateStyleBoard,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async (screenShotFileUri: string) => {
            if (!token) throw new Error("No auth token found");
            if (!draftStyleBoards || currentStyleBoardIndex === -1)
                throw new Error("No draft style board found");

            const client = createClient(token);
            const payload = buildUpdatedVbPayload(
                draftStyleBoards[0],
                draftStyleBoards[currentStyleBoardIndex],
                screenShotFileUri,
            );
            const form: any = {};

            if (payload.title) form.title = payload.title;
            if (payload.description) form.description = payload.description;

            if (payload.colors) {
                form.colors = JSON.stringify(payload.colors);
            }

            if (payload.images) {
                form.images = JSON.stringify(payload.images);
            }

            if (payload.keywords) {
                form.keywords = JSON.stringify(payload.keywords);
            }

            if (payload.imageFiles) {
                form.imageFiles = payload.imageFiles;
            }

            if (payload.screenshotFile) {
                form.screenshotFile = payload.screenshotFile;
            }
            const res = await client.api.visionboard[
                draftStyleBoards[0].id
            ].$patch({
                form,
            });

            if (!res.ok) {
                throw new Error(
                    `Failed to update style board: ${res.statusText}`,
                );
            }
            const data = await res.json();
            console.log("[StyleBoard] Updated successfully — id:", data.id, "title:", data.title, "keywords:", data.keywords?.map((k: any) => k.keyword), "colors:", data.colors?.map((c: any) => c.hexCode));
            return data;
        },
        onSuccess: async (data: remoteVb) => {
            setRemoteVbDetail(data);
            await queryClient.refetchQueries({
                queryKey: ["visionboard"],
            });
        },
    });

    return { updateStyleBoard, isPending, isError };
};

/**
 * Builds the payload for updating a vision board
 * @param original
 * @param current
 * @param screenShotFileUri
 * @returns Partial<UpdatedVbInput> - only includes fields that have changed
 */
const buildUpdatedVbPayload = (
    original: draftVb,
    current: draftVb,
    screenShotFileUri: string,
): UpdatedVbInput & { imageFiles?: File[] } => {
    const payload: UpdatedVbInput & { imageFiles?: File[] } = {};

    if (current.title !== original.title) payload.title = current.title;
    if (current.description !== original.description)
        payload.description = current.description;
    if (screenShotFileUri)
        payload.screenshotFile = {
            uri: screenShotFileUri,
            name: `screenshot-${Date.now()}.png`,
            type: "image/png",
        };

    /* ----------- */
    // colors
    /* ----------- */
    if (current.colors) {
        payload.colors = {};

        // update
        if (original.colors?.length && current.colors.length) {
            const update = current.colors
                .filter(
                    (c) =>
                        c.id !== null &&
                        original.colors.some(
                            (color) =>
                                color.id === c.id &&
                                (color.hexCode !== c.hexCode ||
                                    color.dominant !== c.dominant),
                        ),
                )
                .map((c) => ({
                    id: c.id!,
                    hexCode: c.hexCode,
                    dominant: c.dominant,
                }));

            if (update.length) {
                payload.colors.update = update;
            }
        }

        // insert
        const insert = current.colors.filter(
            (cc) => !original.colors.some((oc) => oc.id === cc.id),
        );
        if (insert.length)
            payload.colors.insert = insert.map((c) => ({
                hexCode: c.hexCode,
                dominant: c.dominant,
            }));

        // delete
        const del = (() => {
            const ids = original.colors
                .filter((oc) => !current.colors.some((c) => c.id === oc.id))
                .map((c) => c.id)
                .filter((id): id is string => id !== null);

            return ids.length > 0 ? ids : null;
        })();
        if (del && del.length) {
            payload.colors.delete = del;
        }
    }

    /* ----------- */
    // images
    /* ----------- */
    if (current.images) {
        payload.images = {};

        // update
        const update = current.images
            .filter((img): img is remoteImage => "url" in img)
            .filter((img) =>
                original.images?.some(
                    (oimg) =>
                        oimg.id === img.id &&
                        JSON.stringify(oimg) !== JSON.stringify(img),
                ),
            )
            .map((img) => ({
                id: img.id,
                x: img.x,
                y: img.y,
                width: img.width,
                height: img.height,
                rotation: img.rotation,
                zIndex: img.zIndex,
            }));
        if (update.length) payload.images.update = update;

        // insert
        const insert = current.images.filter(
            (img): img is localImage => "file" in img,
        );

        if (insert.length) {
            payload.images.insert = insert.map((img) => ({
                x: img.x,
                y: img.y,
                width: img.width,
                height: img.height,
                rotation: img.rotation,
                zIndex: img.zIndex,
            }));
            payload.imageFiles = insert.map((img) => ({
                uri: img.file.uri,
                name: img.file.name,
                type: img.file.type,
            })) as unknown as File[];
        }

        // delete
        const del = original.images
            .filter((img): img is remoteImage => "url" in img)
            .filter(
                (oimg) =>
                    !current.images?.some(
                        (cimg) => "url" in cimg && cimg.id === oimg.id,
                    ),
            )
            .map((img) => img.id);
        if (del && del.length) payload.images.delete = del;
    }

    /* ----------- */
    // keywords
    /* ----------- */
    if (current.keywords) {
        payload.keywords = {};

        // update
        const update = current.keywords
            .filter((kw) =>
                original.keywords?.some(
                    (okw) =>
                        okw.id === kw.id &&
                        JSON.stringify(okw) !== JSON.stringify(kw),
                ),
            )
            .map((kw) => ({
                id: kw.id,
                keyword: kw.keyword,
                x: kw.x,
                y: kw.y,
                fontSize: kw.fontSize,
                rotation: kw.rotation,
                zIndex: kw.zIndex,
            }));
        if (update.length) {
            payload.keywords.update = update;
        }

        // insert
        const insert = current.keywords.filter(
            (kw) => !original.keywords?.some((okw) => okw.id === kw.id),
        );
        if (insert.length)
            payload.keywords.insert = insert.map((kw) => ({
                keyword: kw.keyword,
                x: kw.x,
                y: kw.y,
                fontSize: kw.fontSize,
                rotation: kw.rotation,
                zIndex: kw.zIndex,
            }));

        // delete
        const del = original.keywords
            ?.filter((okw) => !current.keywords?.some((kw) => kw.id === okw.id))
            .map((kw) => kw.id);
        if (del && del.length) payload.keywords.delete = del;
    }

    return payload;
};

export default useUpdateStyleBoard;
