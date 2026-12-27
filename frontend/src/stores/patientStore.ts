import { create } from 'zustand';

const STORAGE_KEY = 'moncabinet-patient-v1';

export interface PatientNotificationPrefs {
  smsReminder24h: boolean;
  prescriptionAlerts: boolean;
  appointmentConfirmations: boolean;
  healthTips: boolean;
}

interface PatientStoreState {
  favoriteDoctorIds: number[];
  favoriteClinicSlugs: string[];
  notificationPrefs: PatientNotificationPrefs;
  recentSearches: string[];
  toggleFavoriteDoctor: (id: number) => boolean;
  toggleFavoriteClinic: (slug: string) => boolean;
  updateNotificationPrefs: (patch: Partial<PatientNotificationPrefs>) => void;
  addRecentSearch: (query: string) => void;
}

const DEFAULT_PREFS: PatientNotificationPrefs = {
  smsReminder24h: true,
  prescriptionAlerts: true,
  appointmentConfirmations: true,
  healthTips: false,
};

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        favoriteDoctorIds: [3],
        favoriteClinicSlugs: ['horizon-abidjan'],
        notificationPrefs: DEFAULT_PREFS,
        recentSearches: ['Médecine générale', 'Pédiatrie · Cocody'],
      };
    }
    const parsed = JSON.parse(raw);
    return {
      favoriteDoctorIds: Array.isArray(parsed.favoriteDoctorIds) ? parsed.favoriteDoctorIds : [3],
      favoriteClinicSlugs: Array.isArray(parsed.favoriteClinicSlugs) ? parsed.favoriteClinicSlugs : ['horizon-abidjan'],
      notificationPrefs: { ...DEFAULT_PREFS, ...(parsed.notificationPrefs || {}) },
      recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches : [],
    };
  } catch {
    return {
      favoriteDoctorIds: [3],
      favoriteClinicSlugs: ['horizon-abidjan'],
      notificationPrefs: DEFAULT_PREFS,
      recentSearches: [],
    };
  }
}

function persist(state: Pick<PatientStoreState, 'favoriteDoctorIds' | 'favoriteClinicSlugs' | 'notificationPrefs' | 'recentSearches'>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

const initial = loadInitial();

export const usePatientStore = create<PatientStoreState>((set, get) => ({
  ...initial,
  toggleFavoriteDoctor: (id) => {
    const current = get().favoriteDoctorIds;
    const exists = current.includes(id);
    const next = exists ? current.filter((d) => d !== id) : [id, ...current];
    set({ favoriteDoctorIds: next });
    persist({ ...get(), favoriteDoctorIds: next });
    return !exists;
  },
  toggleFavoriteClinic: (slug) => {
    const current = get().favoriteClinicSlugs;
    const exists = current.includes(slug);
    const next = exists ? current.filter((s) => s !== slug) : [slug, ...current];
    set({ favoriteClinicSlugs: next });
    persist({ ...get(), favoriteClinicSlugs: next });
    return !exists;
  },
  updateNotificationPrefs: (patch) => {
    const next = { ...get().notificationPrefs, ...patch };
    set({ notificationPrefs: next });
    persist({ ...get(), notificationPrefs: next });
  },
  addRecentSearch: (query) => {
    const clean = query.trim();
    if (!clean) return;
    const next = [clean, ...get().recentSearches.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    set({ recentSearches: next });
    persist({ ...get(), recentSearches: next });
  },
}));
