import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from '@/i18n';

export type Theme = 'light' | 'dark' | 'system';
export interface Toast { id: number; text: string }

interface UiState {
  theme: Theme;
  lang: Lang;
  soundOn: boolean;
  pushOn: boolean;
  toasts: Toast[];
  setTheme(t: Theme): void;
  setLang(l: Lang): void;
  setSound(v: boolean): void;
  setPush(v: boolean): void;
  toast(text: string): void;
}

let toastId = 0;

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system', lang: 'en', soundOn: true, pushOn: false, toasts: [],
      setTheme: (theme) => set({ theme }),
      setLang: (lang) => set({ lang }),
      setSound: (soundOn) => set({ soundOn }),
      setPush: (pushOn) => set({ pushOn }),
      toast: (text) => {
        const id = ++toastId;
        set((s) => ({ toasts: [...s.toasts, { id, text }] }));
        setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600);
      },
    }),
    { name: 'dhru-ui', partialize: (s) => ({ theme: s.theme, lang: s.lang, soundOn: s.soundOn, pushOn: s.pushOn }) },
  ),
);
