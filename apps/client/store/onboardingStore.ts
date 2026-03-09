import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

type OnboardingStore = {
    hasSeenOnboarding: boolean;
    hasSeenHomeTip: boolean;
    hasSeenRecolouringTip: boolean;
    _hydrated: boolean;
    completeOnboarding: () => void;
    resetOnboarding: () => void;
    markHomeTipSeen: () => void;
    resetHomeTip: () => void;
    markRecolouringTipSeen: () => void;
    _setHydrated: () => void;
};

export const useOnboardingStore = create<OnboardingStore>()(
    persist(
        (set) => ({
            hasSeenOnboarding: false,
            hasSeenHomeTip: false,
            hasSeenRecolouringTip: false,
            _hydrated: false,
            completeOnboarding: () => set({ hasSeenOnboarding: true }),
            resetOnboarding: () =>
                set({
                    hasSeenOnboarding: false,
                    hasSeenHomeTip: false,
                    hasSeenRecolouringTip: false,
                }),
            markHomeTipSeen: () => set({ hasSeenHomeTip: true }),
            resetHomeTip: () => set({ hasSeenHomeTip: false }),
            markRecolouringTipSeen: () => set({ hasSeenRecolouringTip: true }),
            _setHydrated: () => set({ _hydrated: true }),
        }),
        {
            name: "onboarding-storage",
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                hasSeenOnboarding: state.hasSeenOnboarding,
                hasSeenHomeTip: state.hasSeenHomeTip,
                hasSeenRecolouringTip: state.hasSeenRecolouringTip,
            }),
            onRehydrateStorage: () => (state) => {
                state?._setHydrated();
            },
        },
    ),
);
