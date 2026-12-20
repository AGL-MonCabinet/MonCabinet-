import { create } from 'zustand';

const STORAGE_KEY = 'moncabinet-patient-v1';

export type PatientNotificationCategory = 'rdv' | 'dossier' | 'rappel' | 'info';

export interface PatientNotificationItem {
  id: string;
  title: string;
  message: string;
  category: PatientNotificationCategory;
  createdAt: string;
  read: boolean;
  actionTo?: string;
}

export interface PatientNotificationPrefs {
  smsReminder24h: boolean;
  prescriptionAlerts: boolean;
  appointmentConfirmations: boolean;
  healthTips: boolean;
}

interface PatientStoreState {
  favoriteDoctorIds: number[];
  favoriteClinicSlugs: string[];
  notifications: PatientNotificationItem[];
  notificationPrefs: PatientNotificationPrefs;
  recentSearches: string[];
  toggleFavoriteDoctor: (id: number) => boolean;
  toggleFavoriteClinic: (slug: string) => boolean;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (item: Omit<PatientNotificationItem, 'id' | 'createdAt' | 'read'>) => void;
  updateNotificationPrefs: (patch: Partial<PatientNotificationPrefs>) => void;
  addRecentSearch: (query: string) => void;
}

const DEFAULT_NOTIFICATIONS: PatientNotificationItem[] = [
  {
    id: 'notif-rdv-upcoming',
    title: 'Rappel de rendez-vous confirmé',
    message: 'Votre consultation avec Dr Aminata Diallo (Cabinet Médical Horizon) est prévue prochainement.',
    category: 'rappel',
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    read: false,
    actionTo: '/patient/rendez-vous',
  },
  {
    id: 'notif-ord-ready',
    title: 'Nouvelle ordonnance disponible',
    message: 'Votre ordonnance signée ORD-2026-1128 est prête au format PDF dans votre dossier médical.',
    category: 'dossier',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    read: false,
    actionTo: '/patient/dossier-medical',
  },
  {
    id: 'notif-sms-active',
    title: 'Rappels SMS activés',
    message: 'Vous recevrez un SMS de rappel 24h avant chaque rendez-vous confirmé.',
    category: 'info',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    read: true,
    actionTo: '/patient/parametres',
  },
];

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
        notifications: DEFAULT_NOTIFICATIONS,
        notificationPrefs: DEFAULT_PREFS,
        recentSearches: ['Médecine générale', 'Pédiatrie · Cocody'],
      };
    }
    const parsed = JSON.parse(raw);
    return {
      favoriteDoctorIds: Array.isArray(parsed.favoriteDoctorIds) ? parsed.favoriteDoctorIds : [3],
      favoriteClinicSlugs: Array.isArray(parsed.favoriteClinicSlugs) ? parsed.favoriteClinicSlugs : ['horizon-abidjan'],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : DEFAULT_NOTIFICATIONS,
      notificationPrefs: { ...DEFAULT_PREFS, ...(parsed.notificationPrefs || {}) },
      recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches : [],
    };
  } catch {
    return {
      favoriteDoctorIds: [3],
      favoriteClinicSlugs: ['horizon-abidjan'],
      notifications: DEFAULT_NOTIFICATIONS,
      notificationPrefs: DEFAULT_PREFS,
      recentSearches: [],
    };
  }
}

function persist(state: Pick<PatientStoreState, 'favoriteDoctorIds' | 'favoriteClinicSlugs' | 'notifications' | 'notificationPrefs' | 'recentSearches'>) {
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
  markNotificationRead: (id) => {
    const next = get().notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    set({ notifications: next });
    persist({ ...get(), notifications: next });
  },
  markAllNotificationsRead: () => {
    const next = get().notifications.map((n) => ({ ...n, read: true }));
    set({ notifications: next });
    persist({ ...get(), notifications: next });
  },
  addNotification: (item) => {
    const created: PatientNotificationItem = {
      ...item,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const next = [created, ...get().notifications].slice(0, 30);
    set({ notifications: next });
    persist({ ...get(), notifications: next });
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
