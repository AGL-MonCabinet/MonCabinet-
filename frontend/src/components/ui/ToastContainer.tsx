import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { ToastVariant, useToastStore } from '../../stores/toastStore';

const ICON_MAP: Record<ToastVariant, React.ReactNode> = {
  success: <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" />,
  error: <AlertCircle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />,
  warning: <AlertTriangle className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />,
  info: <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />,
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismiss } = useToastStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[min(92vw,360px)] no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-card border border-surface-border shadow-float"
        >
          {ICON_MAP[t.variant]}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink-primary">{t.title}</p>
            {t.description && <p className="text-xs text-ink-muted mt-0.5">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Fermer la notification"
            className="text-ink-muted hover:text-ink-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
