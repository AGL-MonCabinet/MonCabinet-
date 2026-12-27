import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Strictly faceless abstract geometric variants supported by boring-avatars.
 * "beam" is intentionally excluded because it renders eyes and a mouth.
 */
export type AvatarVariant = 'bauhaus' | 'marble' | 'ring' | 'sunset' | 'pixel';

export const AVATAR_VARIANTS: { id: AvatarVariant; label: string }[] = [
  { id: 'bauhaus', label: 'Bauhaus' },
  { id: 'marble', label: 'Marble' },
  { id: 'ring', label: 'Ring' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'pixel', label: 'Pixel' },
];

export interface AvatarPalette {
  id: string;
  label: string;
  colors: string[];
}

export const AVATAR_PALETTES: AvatarPalette[] = [
  {
    id: 'medical',
    label: 'Médical',
    colors: ['#1B787B', '#2F8A8D', '#76B5B7', '#0F4C4F', '#DDEEEE'],
  },
  {
    id: 'sage',
    label: 'Sauge',
    colors: ['#135658', '#3B8F86', '#8FC1B5', '#DAEBE6', '#264653'],
  },
  {
    id: 'ocean',
    label: 'Océan',
    colors: ['#0F4C5C', '#1B787B', '#38A3A5', '#90E0EF', '#1D3557'],
  },
  {
    id: 'terracotta',
    label: 'Terre',
    colors: ['#1B787B', '#C27C48', '#E9C46A', '#264653', '#EDE7DC'],
  },
  {
    id: 'graphite',
    label: 'Graphite',
    colors: ['#18181B', '#3F3F46', '#71717A', '#CBD5E1', '#1B787B'],
  },
];

export interface AvatarPreference {
  seed: string;
  variant: AvatarVariant;
  paletteId: string;
}

export function normalizeAvatarKey(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).trim().toLowerCase();
}

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

export function getPaletteById(paletteId?: string): AvatarPalette {
  return AVATAR_PALETTES.find((p) => p.id === paletteId) ?? AVATAR_PALETTES[0];
}

export function getDefaultAvatarConfig(seedInput: string): AvatarPreference {
  const cleanSeed = seedInput.trim() || 'moncabinet-user';
  const h = hashString(cleanSeed);
  const variant = AVATAR_VARIANTS[h % AVATAR_VARIANTS.length].id;
  const palette = AVATAR_PALETTES[(h >>> 4) % AVATAR_PALETTES.length];
  return {
    seed: cleanSeed,
    variant,
    paletteId: palette.id,
  };
}

interface AvatarStoreState {
  preferences: Record<string, AvatarPreference>;
  photos: Record<string, string>;
  setPreference: (userKey: string | number, pref: AvatarPreference) => void;
  resetPreference: (userKey: string | number) => void;
  setPhoto: (userKey: string | number, dataUrl: string) => void;
  removePhoto: (userKey: string | number) => void;
}

export const useAvatarStore = create<AvatarStoreState>()(
  persist(
    (set) => ({
      preferences: {},
      photos: {},
      setPreference: (userKey, pref) => {
        const key = normalizeAvatarKey(userKey);
        if (!key) return;
        set((state) => ({
          preferences: {
            ...state.preferences,
            [key]: pref,
          },
        }));
      },
      resetPreference: (userKey) => {
        const key = normalizeAvatarKey(userKey);
        if (!key) return;
        set((state) => {
          const next = { ...state.preferences };
          delete next[key];
          return { preferences: next };
        });
      },
      setPhoto: (userKey, dataUrl) => {
        const key = normalizeAvatarKey(userKey);
        if (!key) return;
        set((state) => ({
          photos: {
            ...state.photos,
            [key]: dataUrl,
          },
        }));
      },
      removePhoto: (userKey) => {
        const key = normalizeAvatarKey(userKey);
        if (!key) return;
        set((state) => {
          const next = { ...state.photos };
          delete next[key];
          return { photos: next };
        });
      },
    }),
    {
      name: 'moncabinet-avatars-v1',
    }
  )
);
