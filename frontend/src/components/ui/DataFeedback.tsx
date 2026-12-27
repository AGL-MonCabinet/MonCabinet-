import React from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';

import { UserAvatar } from './UserAvatar';

export const Avatar: React.FC<{
  id?: string | number | null;
  name: string;
  src?: string | null;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}> = ({ id, name, src, color, size = 'md' }) => (
  <UserAvatar id={id ?? name} name={name} src={src} color={color} size={size} />
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse rounded-lg bg-surface-border/60 ${className}`} />
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-10 px-4 rounded-2xl border border-dashed border-surface-border bg-surface-card/60">
    <div className="w-11 h-11 rounded-full bg-brand-soft text-brand flex items-center justify-center mb-3">
      {icon || <Inbox className="w-5 h-5" />}
    </div>
    <h3 className="text-sm font-semibold text-ink-primary">{title}</h3>
    <p className="text-xs text-ink-muted max-w-sm mt-1">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{ message?: string; onRetry?: () => void }> = ({
  message = 'Impossible de charger les données.',
  onRetry,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-8 px-4 rounded-2xl border border-rose-500/25 bg-rose-500/5">
    <AlertTriangle className="w-6 h-6 text-status-danger mb-2" />
    <p className="text-sm font-medium text-ink-primary">{message}</p>
    {onRetry && (
      <Button variant="tertiary" size="sm" className="mt-3" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={onRetry}>
        Réessayer
      </Button>
    )}
  </div>
);

export const Pagination: React.FC<{
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}> = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-3 border-t border-surface-border text-xs text-ink-muted">
      <span>
        Page <strong className="text-ink-primary">{page + 1}</strong> sur {totalPages}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="tertiary"
          size="sm"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          icon={<ChevronLeft className="w-3.5 h-3.5" />}
        >
          Précédent
        </Button>
        <Button
          variant="tertiary"
          size="sm"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Suivant
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
};
