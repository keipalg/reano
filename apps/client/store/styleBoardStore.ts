import { create } from "zustand";

export type localImage = {
    file: {
        uri: string;
        name: string;
        type: string;
    };
    meta: {
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
        rotation: number;
        zIndex: number;
    };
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
    title: string;
    description: string;
    colors: Color[];
    images: localImage[];
    keywords: Keyword[];
};

export type Color = {
    id: string;
    dominant: boolean;
    hexCode: string;
};

export type Keyword = {
    id: string;
    vbId: string;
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

    /* -------------------------- */
    // Downloaded Style Board List
    /* -------------------------- */
    styleBoards: StyleBoard[] | null;
    setStyleBoards: (styleBoards: StyleBoard[]) => void;
    getSyleBoardById: (id: string) => StyleBoard | null;

    /* -------------------------- */
    // Operation Snapshots (for Undo/Redo)
    /* -------------------------- */
    draftSnapshots: draftVb[] | undefined;
    currentSnapshotIndex: number;
}

export const useStyleBoardStore = create<StyleBoardState>((set) => ({
    /* -------------------------- */
    // Bottom Sheet Handler
    /* -------------------------- */
    isNewStyleBoardBottomSheetOpen: false,
    openBottomSheet: () => set({ isNewStyleBoardBottomSheetOpen: true }),
    closeBottomSheet: () => set({ isNewStyleBoardBottomSheetOpen: false }),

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
        set({ remoteVbDetail: vbDetail }),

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

    /* -------------------------- */
    // Operation Snapshots (for Undo/Redo)
    /* -------------------------- */
    draftSnapshots: undefined,
    currentSnapshotIndex: -1,
}));
