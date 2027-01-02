import { create } from 'zustand';
import { AuthResponse, Role, UserProfile } from '../types/api';

const STORAGE_KEY = 'moncabinet-auth-v1';
export const DEMO_MODE_ENABLED = import.meta.env.DEV;
export const DEMO_ACCESS_TOKEN = 'moncabinet-demo-access-token';
export const DEMO_PATIENT_ACCESS_TOKEN = 'moncabinet-demo-patient-access-token';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserProfile | null;
  setSession: (auth: AuthResponse) => void;
  clearSession: () => void;
  hasRole: (role: Role) => boolean;
  hasAnyRole: (...roles: Role[]) => boolean;
}

function loadInitial(): { accessToken: string | null; refreshToken: string | null; user: UserProfile | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { accessToken: null, refreshToken: null, user: null };
    const parsed = JSON.parse(raw);
    if (
      parsed.accessToken === DEMO_ACCESS_TOKEN ||
      (!DEMO_MODE_ENABLED && parsed.accessToken === DEMO_PATIENT_ACCESS_TOKEN)
    ) {
      localStorage.removeItem(STORAGE_KEY);
      return { accessToken: null, refreshToken: null, user: null };
    }
    return {
      accessToken: parsed.accessToken ?? null,
      refreshToken: parsed.refreshToken ?? null,
      user: parsed.user ?? null,
    };
  } catch {
    return { accessToken: null, refreshToken: null, user: null };
  }
}

const initial = loadInitial();

export const useAuthStore = create<AuthState>((set, get) => ({
  ...initial,
  setSession: (auth) => {
    try {
      if (auth.accessToken === DEMO_ACCESS_TOKEN) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            accessToken: auth.accessToken,
            refreshToken: auth.refreshToken,
            user: auth.user,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
    set({
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
      user: auth.user,
    });
  },
  clearSession: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ accessToken: null, refreshToken: null, user: null });
  },
  hasRole: (role) => {
    const user = get().user;
    return !!user && user.roles.includes(role);
  },
  hasAnyRole: (...roles) => {
    const user = get().user;
    return !!user && roles.some((r) => user.roles.includes(r));
  },
}));
