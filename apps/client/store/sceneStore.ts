import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Scene {
    id: string;
    userId: string | null;
    vbId: string | null;
    title: string;
    roomType: string | null;
    thumbnailPath: string | null;
    createdAt: string;
    updatedAt: string;
    // Local cache fields
    thumbnailS3Path?: string; // Track S3 path for cache invalidation
    thumbnailUrl?: string; // Local file URI (file://) or signed URL
}

interface SceneState {
    scenes: Scene[];
    isLoading: boolean;
    isSyncing: boolean;
    lastSyncedAt: string | null;
    isOffline: boolean;
    error: string | null;

    setScenes: (scenes: Scene[]) => void;
    mergeScenes: (newScenes: Scene[]) => void;
    addScene: (scene: Scene) => void;
    updateScene: (id: string, updates: Partial<Scene>) => void;
    removeScene: (id: string) => void;
    setLoading: (isLoading: boolean) => void;
    setSyncing: (isSyncing: boolean) => void;
    setLastSyncedAt: (timestamp: string) => void;
    setOffline: (isOffline: boolean) => void;
    setError: (error: string | null) => void;
    clearError: () => void;
}

const STORAGE_KEY = "scene-storage";

export const useSceneStore = create<SceneState>()(
    persist(
        (set, get) => ({
            scenes: [],
            isLoading: false,
            isSyncing: false,
            lastSyncedAt: null,
            isOffline: false,
            error: null,

            setScenes: (scenes) => set({ scenes }),

            mergeScenes: (newScenes) => {
                const currentScenes = get().scenes;
                const sceneMap = new Map(currentScenes.map((s) => [s.id, s]));

                newScenes.forEach((newScene) => {
                    sceneMap.set(newScene.id, newScene);
                });

                // Sort by updatedAt descending (most recent first)
                const mergedScenes = Array.from(sceneMap.values()).sort(
                    (a, b) =>
                        new Date(b.updatedAt).getTime() -
                        new Date(a.updatedAt).getTime(),
                );

                set({ scenes: mergedScenes });
            },

            addScene: (scene) => {
                const currentScenes = get().scenes;
                const exists = currentScenes.find((s) => s.id === scene.id);
                if (!exists) {
                    set({ scenes: [scene, ...currentScenes] });
                }
            },

            updateScene: (id, updates) => {
                const currentScenes = get().scenes;
                set({
                    scenes: currentScenes.map((scene) =>
                        scene.id === id ? { ...scene, ...updates } : scene
                    ),
                });
            },

            removeScene: (id) => {
                const currentScenes = get().scenes;
                set({
                    scenes: currentScenes.filter((scene) => scene.id !== id),
                });
            },

            setLoading: (isLoading) => set({ isLoading }),

            setSyncing: (isSyncing) => set({ isSyncing }),

            setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),

            setOffline: (isOffline) => set({ isOffline }),

            setError: (error) => set({ error }),

            clearError: () => set({ error: null }),
        }),
        {
            name: STORAGE_KEY,
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                scenes: state.scenes,
                lastSyncedAt: state.lastSyncedAt,
            }),
        }
    )
);
