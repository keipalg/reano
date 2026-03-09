import { create } from "zustand";

export type ToastVariant = "success" | "warning" | "neutral";

type ToastStore = {
    message: string | null;
    variant: ToastVariant;
    show: (message: string, variant?: ToastVariant) => void;
    dismiss: () => void;
};

export const useToastStore = create<ToastStore>((set) => ({
    message: null,
    variant: "success",
    show: (message, variant = "success") => set({ message, variant }),
    dismiss: () => set({ message: null }),
}));
