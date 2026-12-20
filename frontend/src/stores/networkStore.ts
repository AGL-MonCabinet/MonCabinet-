import { create } from 'zustand';

export type NetworkStatus = 'online' | 'unstable' | 'offline' | 'syncing';

/** Opération administrative non sensible mise en attente hors ligne (jamais de donnée médicale). */
export interface PendingAdminOp {
  id: string;
  cabinetId: number;
  userId: number;
  label: string;
  method: 'POST' | 'PATCH' | 'PUT';
  path: string;
  body: unknown;
  createdAt: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const QUEUE_KEY = 'moncabinet-offline-ops-v1';

function loadQueue(): PendingAdminOp[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface NetworkState {
  status: NetworkStatus;
  pendingOps: PendingAdminOp[];
  deferredPrompt: BeforeInstallPromptEvent | null;
  installDismissed: boolean;
  isStandalone: boolean;
  swUpdateReady: boolean;
  swWaitingWorker: ServiceWorker | null;
  setStatus: (s: NetworkStatus) => void;
  enqueueOp: (op: Omit<PendingAdminOp, 'id' | 'createdAt'>) => void;
  removeOp: (id: string) => void;
  clearOpsForOtherUser: (cabinetId: number | null, userId: number) => void;
  clearAllOps: () => void;
  setDeferredPrompt: (ev: BeforeInstallPromptEvent | null) => void;
  dismissInstall: () => void;
  setStandalone: (v: boolean) => void;
  setSwUpdate: (worker: ServiceWorker | null) => void;
}

export const useNetworkStore = create<NetworkState>((set, get) => ({
  status: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online',
  pendingOps: loadQueue(),
  deferredPrompt: null,
  installDismissed: typeof sessionStorage !== 'undefined' && sessionStorage.getItem('pwa-install-dismissed') === '1',
  isStandalone:
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true),
  swUpdateReady: false,
  swWaitingWorker: null,
  setStatus: (status) => set({ status }),
  enqueueOp: (op) => {
    const next: PendingAdminOp = {
      ...op,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [...get().pendingOps, next];
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    set({ pendingOps: updated });
  },
  removeOp: (id) => {
    const updated = get().pendingOps.filter((o) => o.id !== id);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    set({ pendingOps: updated });
  },
  clearOpsForOtherUser: (cabinetId, userId) => {
    const filtered =
      cabinetId === null
        ? []
        : get().pendingOps.filter((o) => o.cabinetId === cabinetId && o.userId === userId);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(filtered));
    } catch {
      // ignore
    }
    set({ pendingOps: filtered });
  },
  clearAllOps: () => {
    try {
      localStorage.removeItem(QUEUE_KEY);
    } catch {
      // ignore
    }
    set({ pendingOps: [] });
  },
  setDeferredPrompt: (deferredPrompt) => set({ deferredPrompt }),
  dismissInstall: () => {
    try {
      sessionStorage.setItem('pwa-install-dismissed', '1');
    } catch {
      // ignore
    }
    set({ installDismissed: true });
  },
  setStandalone: (isStandalone) => set({ isStandalone }),
  setSwUpdate: (swWaitingWorker) => set({ swUpdateReady: !!swWaitingWorker, swWaitingWorker }),
}));
