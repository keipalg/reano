import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface RecolouredImageRecord {
    id: string;
    userId: string;
    sceneId: string | null;
    path: string;
    area: string | null;
    hexCode: string | null;
    rgbValue: string | null;
    pantoneCode: string | null;
    pantoneName: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface StoredRecolouredImage {
    record: RecolouredImageRecord;
    /** Local file:// URI from thumbnail cache — persisted, never expires. */
    thumbnailUrl: string | undefined;
    /** Signed S3 URL for full-res display — NOT persisted, expires and is refreshed on each sync. */
    url?: string;
}

interface RecolouredImageState {
    images: StoredRecolouredImage[];
    lastSyncedAt: string | null;
    isLoading: boolean;
    isSyncing: boolean;
    error: string | null;

    /** Replace the full list with server data. Returns IDs of images that were deleted. */
    syncWithServer: (incoming: StoredRecolouredImage[]) => string[];
    addImage: (image: StoredRecolouredImage) => void;
    updateImageThumbnail: (id: string, thumbnailUrl: string) => void;
    removeImage: (id: string) => void;
    setLoading: (isLoading: boolean) => void;
    setSyncing: (isSyncing: boolean) => void;
    setLastSyncedAt: (timestamp: string) => void;
    setError: (error: string | null) => void;
    clearError: () => void;
}

export const useRecolouredImageStore = create<RecolouredImageState>()(
    persist(
        (set, get) => ({
            images: [],
            lastSyncedAt: null,
            isLoading: false,
            isSyncing: false,
            error: null,

            syncWithServer: (incoming) => {
                const current = get().images;
                const incomingIds = new Set(incoming.map((i) => i.record.id));

                const deletedIds = current
                    .filter((i) => !incomingIds.has(i.record.id))
                    .map((i) => i.record.id);

                // Preserves cached local file URIs so a sync doesn't overwrite them.
                const currentThumbnailMap = new Map(
                    current.map((i) => [i.record.id, i.thumbnailUrl]),
                );

                const merged = incoming.map((i) => ({
                    ...i,
                    thumbnailUrl:
                        // Prefer the existing local file URI; fall back to whatever
                        // the sync provided (signed URL or undefined).
                        currentThumbnailMap.get(i.record.id) ?? i.thumbnailUrl,
                }));

                const sorted = [...merged].sort(
                    (a, b) =>
                        new Date(b.record.createdAt).getTime() -
                        new Date(a.record.createdAt).getTime(),
                );

                set({ images: sorted });
                return deletedIds;
            },

            addImage: (image) => {
                const current = get().images;
                const exists = current.find((i) => i.record.id === image.record.id);
                if (!exists) {
                    set({ images: [image, ...current] });
                }
            },

            updateImageThumbnail: (id, thumbnailUrl) => {
                set({
                    images: get().images.map((i) =>
                        i.record.id === id ? { ...i, thumbnailUrl } : i,
                    ),
                });
            },

            removeImage: (id) => {
                set({ images: get().images.filter((i) => i.record.id !== id) });
            },

            setLoading: (isLoading) => set({ isLoading }),
            setSyncing: (isSyncing) => set({ isSyncing }),
            setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
            setError: (error) => set({ error }),
            clearError: () => set({ error: null }),
        }),
        {
            name: "recoloured-image-storage",
            storage: createJSONStorage(() => AsyncStorage),
            // Only persist the list and sync timestamp.
            // `url` (signed S3 URL) is intentionally excluded — it expires.
            partialize: (state) => ({
                images: state.images.map(({ url: _url, ...rest }) => rest),
                lastSyncedAt: state.lastSyncedAt,
            }),
            version: 1,
            // Clear stale data when the schema version bumps so the store
            // rehydrates cleanly. The useFocusEffect sync will repopulate
            // from the server on next render.
            migrate: () => ({ images: [], lastSyncedAt: null }),
        },
    ),
);
