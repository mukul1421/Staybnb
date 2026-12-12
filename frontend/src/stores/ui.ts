/** App-wide UI state: toasts, the login dialog, the save dialog and display currency. */
import { create } from "zustand";
import type { Currency } from "@/lib/format";

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

interface UiState {
  toasts: Toast[];
  login: { open: boolean; title: string; onSuccess?: () => void };
  savingListingId: number | null;
  currency: Currency;
  toast: (message: string, action?: Toast["action"]) => void;
  dismissToast: (id: number) => void;
  openLogin: (options?: { title?: string; onSuccess?: () => void }) => void;
  closeLogin: () => void;
  setSavingListing: (id: number | null) => void;
  setCurrency: (currency: Currency) => void;
}

const TOAST_MS = 4000;
const LOGIN_TITLE = "Log in or sign up";
let nextToastId = 1;

export const useUi = create<UiState>((set, get) => ({
  toasts: [],
  login: { open: false, title: LOGIN_TITLE },
  savingListingId: null,
  currency: "INR",
  toast: (message, action) => {
    const id = nextToastId++;
    set({ toasts: [...get().toasts.slice(-2), { id, message, action }] });
    setTimeout(() => get().dismissToast(id), TOAST_MS);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
  openLogin: ({ title = LOGIN_TITLE, onSuccess } = {}) =>
    set({ login: { open: true, title, onSuccess } }),
  closeLogin: () => set({ login: { open: false, title: LOGIN_TITLE } }),
  setSavingListing: (id) => set({ savingListingId: id }),
  setCurrency: (currency) => set({ currency }),
}));
