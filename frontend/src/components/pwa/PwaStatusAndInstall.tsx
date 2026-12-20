import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Share, WifiOff, AlertTriangle, X, CloudUpload } from 'lucide-react';
import { useNetworkStore } from '../../stores/networkStore';
import { useAuthStore } from '../../stores/authStore';
import { apiFetch } from '../../lib/api';
import { toast } from '../../stores/toastStore';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export const NetworkStatusPill: React.FC = () => {
  const { status, pendingOps } = useNetworkStore();
  const user = useAuthStore((s) => s.user);
  const myPending = user
    ? pendingOps.filter((o) => o.cabinetId === user.cabinetId && o.userId === user.id).length
    : 0;

  if (myPending > 0 && status !== 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-accent-soft text-accent border border-accent/25">
        <CloudUpload className="w-3.5 h-3.5 animate-pulse" />
        <span>Synchronisation ({myPending})</span>
      </span>
    );
  }

  if (status === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25">
        <WifiOff className="w-3.5 h-3.5" />
        <span>Hors ligne{myPending > 0 ? ` (${myPending} en attente)` : ''}</span>
      </span>
    );
  }

  if (status === 'unstable') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>Connexion instable</span>
      </span>
    );
  }

  return null;
};

export const PwaLifecycleManager: React.FC = () => {
  const {
    deferredPrompt,
    installDismissed,
    isStandalone,
    swUpdateReady,
    swWaitingWorker,
    pendingOps,
    status,
    setStatus,
    removeOp,
    clearOpsForOtherUser,
    setDeferredPrompt,
    dismissInstall,
    setStandalone,
  } = useNetworkStore();
  const user = useAuthStore((s) => s.user);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isIos =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  useEffect(() => {
    const onOnline = () => setStatus('online');
    const onOffline = () => setStatus('offline');
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as unknown as Parameters<typeof setDeferredPrompt>[0]);
    };
    const onInstalled = () => {
      setStandalone(true);
      setDeferredPrompt(null);
      toast.success('MonCabinet installé', 'L’application est prête sur votre appareil.');
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [setStatus, setDeferredPrompt, setStandalone]);

  // Sécurité multi-tenant : purger toute opération en attente d'un autre compte ou cabinet
  useEffect(() => {
    if (user) {
      clearOpsForOtherUser(user.cabinetId, user.id);
    }
  }, [user, clearOpsForOtherUser]);

  // Synchronisation contrôlée des opérations administratives non sensibles au retour en ligne
  useEffect(() => {
    if (status !== 'online' || !user) return;
    const ops = pendingOps.filter((o) => o.cabinetId === user.cabinetId && o.userId === user.id);
    if (ops.length === 0) return;

    let cancelled = false;
    (async () => {
      setStatus('syncing');
      for (const op of ops) {
        if (cancelled) break;
        try {
          await apiFetch(op.path, { method: op.method, body: JSON.stringify(op.body) });
          removeOp(op.id);
          toast.success('Action synchronisée', op.label);
        } catch {
          // Stop sync on failure, keep pending for next retry
          break;
        }
      }
      if (!cancelled && navigator.onLine) setStatus('online');
    })();

    return () => {
      cancelled = true;
    };
  }, [status, user, pendingOps, removeOp, setStatus]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      } else {
        dismissInstall();
      }
    } else if (isIos) {
      setShowIosGuide(true);
    }
  };

  const applyUpdate = () => {
    if (swWaitingWorker) {
      swWaitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  };

  const showInstallBanner = !isStandalone && !installDismissed && (!!deferredPrompt || isIos);

  return (
    <>
      {swUpdateReady && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[65] flex items-center gap-3 px-4 py-2.5 rounded-xl bg-ink-primary text-white shadow-float text-xs no-print">
          <span>Une nouvelle version de MonCabinet est disponible.</span>
          <Button size="sm" variant="primary" onClick={applyUpdate} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Mettre à jour
          </Button>
        </div>
      )}

      {showInstallBanner && (
        <div className="fixed bottom-4 left-4 z-50 max-w-sm bg-surface-card border border-surface-border rounded-2xl shadow-float p-3.5 flex items-center gap-3 no-print">
          <img src="/icons/icon.svg" alt="MonCabinet" className="w-10 h-10 rounded-xl shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-ink-primary">Installer MonCabinet</p>
            <p className="text-[11px] text-ink-muted leading-snug">
              Accès rapide sans barre de navigateur sur ordinateur et mobile.
            </p>
          </div>
          <Button size="sm" onClick={handleInstallClick} icon={<Download className="w-3.5 h-3.5" />}>
            Installer
          </Button>
          <button
            type="button"
            onClick={dismissInstall}
            aria-label="Masquer l'invitation d'installation"
            className="p-1 text-ink-muted hover:text-ink-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Modal
        open={showIosGuide}
        onClose={() => setShowIosGuide(false)}
        title="Installer MonCabinet sur iOS (Safari)"
        size="sm"
      >
        <div className="space-y-3 text-sm text-ink-secondary">
          <p>Sur iPhone ou iPad, l’installation s’effectue directement depuis Safari :</p>
          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Appuyez sur le bouton <span className="inline-flex items-center gap-1 font-medium"><Share className="w-3.5 h-3.5" /> Partager</span> en bas de l’écran.
            </li>
            <li>Faites défiler et sélectionnez <strong>« Sur l’écran d’accueil »</strong>.</li>
            <li>Confirmez en appuyant sur <strong>Ajouter</strong>.</li>
          </ol>
        </div>
      </Modal>
    </>
  );
};
