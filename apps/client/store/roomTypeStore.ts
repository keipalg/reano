import { create } from "zustand";

type RoomType = {
    id: string;
    name: string;
    categoryIds: string[];
};

type RoomTypeState = {
    selectedRoomType: RoomType | null;
    setSelectedRoomType: (roomType: RoomType) => void;
    clearRoomType: () => void;
};

export const useRoomTypeStore = create<RoomTypeState>((set) => ({
    selectedRoomType: null,
    setSelectedRoomType: (roomType) => set({ selectedRoomType: roomType }),
    clearRoomType: () => set({ selectedRoomType: null }),
}));
