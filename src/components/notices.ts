import { create } from 'zustand';
import type { Label } from '../locales/quests';
export const toastDuration = 3000;
interface Notices {
  message?: Label;
  show: (message: Label) => void;
  dismiss: () => void;
}
export function createNotices() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return create<Notices>((set, get) => ({
    show(message) {
      if (get().message === message) return;
      clearTimeout(timer);
      set({ message });
      timer = setTimeout(get().dismiss, toastDuration);
    },
    dismiss() {
      clearTimeout(timer);
      timer = undefined;
      set({ message: undefined });
    },
  }));
}
export const useNotices = createNotices();
