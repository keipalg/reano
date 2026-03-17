import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

type CurrentStyleBoardTip =
    | "menu"
    | "color"
    | "gesture"
    | "generate"
    | "bottomSheet"
    | "ARView"
    | null;

type OnboardingStore = {
    hasSeenOnboarding: boolean;
    hasSeenHomeTip: boolean;
    hasSeenRecolouringTip: boolean;
    hasSeenStyleBoardTip: boolean;
    hasSeenARGestureGuide: boolean;
    hasSeenScreenshotTip: boolean;
    currentStyleBoardTip: CurrentStyleBoardTip;
    _hydrated: boolean;
    completeOnboarding: () => void;
    resetOnboarding: () => void;
    markHomeTipSeen: () => void;
    resetHomeTip: () => void;
    markRecolouringTipSeen: () => void;
    markStyleBoardTipSeen: () => void;
    markARGestureGuideSeen: () => void;
    resetARGestureGuide: () => void;
    markScreenshotTipSeen: () => void;
    resetScreenshotTip: () => void;
    setCurrentStyleBoardTip: (tip: CurrentStyleBoardTip) => void;
    resetStyleBoardTip: () => void;
    _setHydrated: () => void;
};

export const useOnboardingStore = create<OnboardingStore>()(
    persist(
        (set) => ({
            hasSeenOnboarding: false,
            hasSeenHomeTip: false,
            hasSeenRecolouringTip: false,
            hasSeenStyleBoardTip: false,
            hasSeenARGestureGuide: false,
            hasSeenScreenshotTip: false,
            currentStyleBoardTip: null,
            _hydrated: false,
            completeOnboarding: () => set({ hasSeenOnboarding: true }),
            resetOnboarding: () =>
                set({
                    hasSeenOnboarding: false,
                    hasSeenHomeTip: false,
                    hasSeenRecolouringTip: false,
                    hasSeenStyleBoardTip: false,
                    hasSeenARGestureGuide: false,
                    hasSeenScreenshotTip: false,
                    currentStyleBoardTip: null,
                }),
            markHomeTipSeen: () => set({ hasSeenHomeTip: true }),
            resetHomeTip: () => set({ hasSeenHomeTip: false }),
            markRecolouringTipSeen: () => set({ hasSeenRecolouringTip: true }),
            markStyleBoardTipSeen: () => set({ hasSeenStyleBoardTip: true }),
            markARGestureGuideSeen: () => set({ hasSeenARGestureGuide: true }),
            resetARGestureGuide: () => set({ hasSeenARGestureGuide: false }),
            markScreenshotTipSeen: () => set({ hasSeenScreenshotTip: true }),
            resetScreenshotTip: () => set({ hasSeenScreenshotTip: false }),
            setCurrentStyleBoardTip: (tip) =>
                set((state) => ({
                    currentStyleBoardTip: tip,
                    hasSeenStyleBoardTip:
                        tip !== null ? true : state.hasSeenStyleBoardTip,
                })),
            resetStyleBoardTip: () => set({ currentStyleBoardTip: null }),
            _setHydrated: () => set({ _hydrated: true }),
        }),
        {
            name: "onboarding-storage",
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                hasSeenOnboarding: state.hasSeenOnboarding,
                hasSeenHomeTip: state.hasSeenHomeTip,
                hasSeenRecolouringTip: state.hasSeenRecolouringTip,
                hasSeenStyleBoardTip: state.hasSeenStyleBoardTip,
                hasSeenARGestureGuide: state.hasSeenARGestureGuide,
                hasSeenScreenshotTip: state.hasSeenScreenshotTip,
                currentStyleBoardTip: state.currentStyleBoardTip,
            }),
            onRehydrateStorage: () => (state) => {
                state?._setHydrated();
            },
        },
    ),
);
