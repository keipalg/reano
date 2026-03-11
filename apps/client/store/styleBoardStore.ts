import { create } from "zustand";

export type localImage = {
    file: {
        uri: string;
        name: string;
        type: string;
    };
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    zIndex: number;
    isNew?: boolean;
};

export type remoteImage = {
    id: string;
    url: string | undefined;
    width: number;
    height: number;
    x: number;
    y: number;
    rotation: number;
    zIndex: number;
};

export type remoteVb = {
    id: string;
    title: string;
    description: string;
    colors: Color[];
    images: remoteImage[];
    keywords: Keyword[];
    roomTypes: remoteRoomType[];
};

export type StyleBoard = {
    id: string;
    userId: string;
    title: string;
    description: string;
    font: string;
    screenshotPath: string | null;
    createdAt: string;
    updatedAt: string;
    roomTypes: {
        id: string;
        name: string;
    }[];
};

export type draftVb = {
    id: string;
    title: string;
    description: string;
    colors: Color[];
    images: (localImage | remoteImage)[];
    keywords: Keyword[];
    roomTypes: remoteRoomType[];
};

export type Color = {
    id: string | null;
    dominant: boolean;
    hexCode: string;
};

export type Keyword = {
    id: string;
    vbId: string;
    keyword: string;
    fontSize: number;
    rotation: number;
    x: number;
    y: number;
    zIndex: number;
};

export type remoteRoomType = {
    id: string;
    name: string;
};

interface StyleBoardState {
    /* -------------------------- */
    // Bottom Sheet Handler
    /* -------------------------- */
    isNewStyleBoardBottomSheetOpen: boolean;
    openBottomSheet: () => void;
    closeBottomSheet: () => void;
    isGenerateBottomSheetOpen: boolean;
    openGenerateBottomSheet: () => void;
    closeGenerateBottomSheet: () => void;

    /* -------------------------- */
    // Create Style Board State
    /* -------------------------- */
    images: localImage[];
    setImages: (images: localImage[]) => void;
    roomTypeIds: string[];
    selectRoomTypes: (ids: string[]) => void;
    resetCreateVb: () => void;

    /* -------------------------- */
    // Downloaded Style Board Details (Not Editable)
    /* -------------------------- */
    remoteVbDetail: remoteVb | null;
    setRemoteVbDetail: (vbDetail: remoteVb) => void;
    resetRemoteVbDetail: () => void;

    /* -------------------------- */
    // Downloaded Style Board List
    /* -------------------------- */
    styleBoards: StyleBoard[] | null;
    setStyleBoards: (styleBoards: StyleBoard[]) => void;
    getSyleBoardById: (id: string) => StyleBoard | null;
    updateStyleBoardScreenshot: (id: string, screenshotPath: string) => void;

    /* -------------------------- */
    // Operation Snapshots (for Undo/Redo)
    /* -------------------------- */
    resetDraftStyleBoards: () => void;
    addDraftStyleBoard: (vb: draftVb, merge?: boolean) => void;
    updateDraftTitle: (title: string) => void;
    draftStyleBoards: draftVb[] | null;
    currentStyleBoardIndex: number;
    undo: () => void;
    redo: () => void;

    /* -------------------------- */
    // Regenerate Style Board State (for Analysis Results)
    /* -------------------------- */
    capturedScreenshot: string | null;
    setCapturedScreenshot: (screenshot: string) => void;
}

export const useStyleBoardStore = create<StyleBoardState>((set) => ({
    /* -------------------------- */
    // Bottom Sheet Handler
    /* -------------------------- */
    isNewStyleBoardBottomSheetOpen: false,
    openBottomSheet: () => set({ isNewStyleBoardBottomSheetOpen: true }),
    closeBottomSheet: () => set({ isNewStyleBoardBottomSheetOpen: false }),
    isGenerateBottomSheetOpen: false,
    openGenerateBottomSheet: () => set({ isGenerateBottomSheetOpen: true }),
    closeGenerateBottomSheet: () => set({ isGenerateBottomSheetOpen: false }),

    /* -------------------------- */
    // Create Style Board State
    /* -------------------------- */
    images: [],
    setImages: (images) => set({ images }),
    roomTypeIds: [],
    selectRoomTypes: (ids) => set({ roomTypeIds: ids }),
    resetCreateVb: () =>
        set({
            images: [],
            roomTypeIds: [],
        }),

    /* -------------------------- */
    // Downloaded Style Board Details (Not Editable)
    /* -------------------------- */
    remoteVbDetail: null,
    setRemoteVbDetail: (vbDetail: remoteVb) =>
        set({
            remoteVbDetail: vbDetail,
            draftStyleBoards: [vbDetail],
            currentStyleBoardIndex: 0,
        }),
    resetRemoteVbDetail: () =>
        set({
            remoteVbDetail: null,
            draftStyleBoards: null,
            currentStyleBoardIndex: -1,
        }),

    /* -------------------------- */
    // Downloaded Style Board List
    /* -------------------------- */
    styleBoards: null,
    setStyleBoards: (styleBoards: StyleBoard[]) => set({ styleBoards }),
    getSyleBoardById: (id: string): StyleBoard | null => {
        const styleBoards = useStyleBoardStore.getState().styleBoards;
        if (!styleBoards) return null;
        return styleBoards.find((sb) => sb.id === id) || null;
    },
    updateStyleBoardScreenshot: (id, screenshotPath) =>
        set((state) => {
            if (!state.styleBoards) return state;
            return {
                styleBoards: state.styleBoards.map((sb) =>
                    sb.id === id ? { ...sb, screenshotPath } : sb,
                ),
            };
        }),

    /* -------------------------- */
    // Operation Snapshots (for Undo/Redo)
    /* -------------------------- */
    resetDraftStyleBoards: () =>
        set({
            draftStyleBoards: null,
            currentStyleBoardIndex: -1,
        }),
    addDraftStyleBoard: (vb: draftVb, merge = false) =>
        set((state) => {
            const currentIndex = state.currentStyleBoardIndex;

            const trimmedSnapshots =
                state.draftStyleBoards?.slice(0, currentIndex + 1) || [];

            let updatedSnapshots;
            if (merge && trimmedSnapshots.length > 0) {
                updatedSnapshots = [
                    ...trimmedSnapshots.slice(0, trimmedSnapshots.length - 1),
                    vb,
                ];
                console.log(
                    "Merging snapshot at index",
                    currentIndex,
                    "with new VB. Total snapshots:",
                    updatedSnapshots.length + 1,
                );
            } else {
                updatedSnapshots = [...trimmedSnapshots, vb];
                console.log(
                    "Adding new snapshot. Total snapshots:",
                    updatedSnapshots.length + 1,
                );
            }
            console.log("New Style Board:", JSON.stringify(vb));
            return {
                draftStyleBoards: updatedSnapshots,
                currentStyleBoardIndex: updatedSnapshots.length - 1,
            };
        }),
    updateDraftTitle: (title: string) =>
        set((state) => {
            if (!state.draftStyleBoards) return state;

            const currentIndex = state.currentStyleBoardIndex;
            const currentDraft = state.draftStyleBoards[currentIndex];
            if (!currentDraft) return state;

            const updatedDraft: draftVb = {
                ...currentDraft,
                title,
            };

            const trimmed = state.draftStyleBoards.slice(0, currentIndex + 1);

            const updatedSnapshots = [...trimmed, updatedDraft];

            console.log(
                "New snapshot created. Total:",
                updatedSnapshots.length,
            );

            return {
                draftStyleBoards: updatedSnapshots,
                currentStyleBoardIndex: updatedSnapshots.length - 1,
            };
        }),
    draftStyleBoards: null,
    currentStyleBoardIndex: -1,
    undo: () =>
        set((state) => {
            if (!state.draftStyleBoards) return state;
            if (state.currentStyleBoardIndex <= 0) return state;
            console.log(
                "Undo: Moving from index",
                state.currentStyleBoardIndex,
                "to",
                state.currentStyleBoardIndex - 1,
            );
            return {
                currentStyleBoardIndex: state.currentStyleBoardIndex - 1,
            };
        }),
    redo: () =>
        set((state) => {
            if (!state.draftStyleBoards) return state;
            if (
                state.currentStyleBoardIndex >=
                state.draftStyleBoards.length - 1
            )
                return state;
            console.log(
                "Redo: Moving from index",
                state.currentStyleBoardIndex,
                "to",
                state.currentStyleBoardIndex + 1,
            );

            return {
                currentStyleBoardIndex: state.currentStyleBoardIndex + 1,
            };
        }),

    /* -------------------------- */
    // Regenerate Style Board State (for Analysis Results)
    /* -------------------------- */
    capturedScreenshot: null,
    setCapturedScreenshot: (screenshot: string) =>
        set({ capturedScreenshot: screenshot }),
}));
