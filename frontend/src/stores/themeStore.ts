import { create } from 'zustand';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeState {
  preference: ThemePreference;
  resolved: 'light' | 'dark';
  setPreference: (pref: ThemePreference) => void;
  init: () => void;
}

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function applyDomTheme(resolved: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
}

const savedPref = (typeof localStorage !== 'undefined'
  ? (localStorage.getItem('moncabinet-theme') as ThemePreference | null)
  : null) || 'system';

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: savedPref,
  resolved: resolveTheme(savedPref),
  setPreference: (preference) => {
    try {
      localStorage.setItem('moncabinet-theme', preference);
    } catch {
      // ignore storage errors
    }
    const resolved = resolveTheme(preference);
    applyDomTheme(resolved);
    set({ preference, resolved });
  },
  init: () => {
    const resolved = resolveTheme(get().preference);
    applyDomTheme(resolved);
    set({ resolved });
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener?.('change', () => {
        if (get().preference === 'system') {
          const next = resolveTheme('system');
          applyDomTheme(next);
          set({ resolved: next });
        }
      });
    }
  },
}));
