import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

type OnboardingStore = {
    hasSeenOnboarding: boolean;
    _hydrated: boolean;
    completeOnboarding: () => void;
    resetOnboarding: () => void;
    _setHydrated: () => void;
};

export const useOnboardingStore = create<OnboardingStore>()(
    persist(
        (set) => ({
            hasSeenOnboarding: false,
            _hydrated: false,
            completeOnboarding: () => set({ hasSeenOnboarding: true }),
            resetOnboarding: () => set({ hasSeenOnboarding: false }),
            _setHydrated: () => set({ _hydrated: true }),
        }),
        {
            name: "onboarding-storage",
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
                hasSeenOnboarding: state.hasSeenOnboarding,
            }),
            onRehydrateStorage: () => (state) => {
                state?._setHydrated();
            },
        },
    ),
);
