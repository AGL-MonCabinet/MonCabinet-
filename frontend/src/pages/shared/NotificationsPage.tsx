import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { AppNotification } from '../../types/api';
import { formatDateTimeFr } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../stores/toastStore';

export const NotificationsPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const queryClient = useQueryClient();
  const queryKey = ['notifications', user?.id];
  const unreadCountKey = ['notifications-unread-count', user?.id];
  const { data: notifications = [], isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => apiFetch<AppNotification[]>('/api/notifications'),
    enabled: Boolean(user),
  });
  const { data: unreadCountResponse } = useQuery({
    queryKey: unreadCountKey,
    queryFn: () => apiFetch<{ count: number }>('/api/notifications/unread-count'),
    enabled: Boolean(user),
  });
  const markRead = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadCountKey });
    },
    onError: () => toast.error('Mise à jour impossible', 'La notification n’a pas pu être marquée comme lue.'),
  });
  const markAllRead = useMutation({
    mutationFn: () => apiFetch('/api/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadCountKey });
    },
    onError: () => toast.error('Mise à jour impossible', 'Les notifications n’ont pas pu être marquées comme lues.'),
  });
  const unreadCount = unreadCountResponse?.count ?? notifications.filter((item) => !item.read).length;
  const visible = filter === 'unread' ? notifications.filter((item) => !item.read) : notifications;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold">Notifications</h1>
          <p className="mt-1 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Confirmations, annulations et informations importantes.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 text-xs font-medium hover:border-light-primary disabled:opacity-60 dark:border-dark-outline-variant dark:bg-dark-surface-container"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Tout marquer comme lu
          </button>
        )}
      </div>
      <div className="flex items-center gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        {(['all', 'unread'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`border-b-2 pb-2.5 text-sm transition-colors ${
              filter === value
                ? 'border-light-primary font-semibold text-light-on-surface dark:border-dark-primary dark:text-dark-on-surface'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface dark:text-dark-on-surface-variant dark:hover:text-dark-on-surface'
            }`}
          >
            {value === 'all' ? `Toutes (${notifications.length})` : `Non lues (${unreadCount})`}
          </button>
        ))}
      </div>
      {isLoading ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : isError ? (
        <ErrorState message="Impossible de charger les notifications." onRetry={() => void refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title={filter === 'unread' ? 'Aucune notification non lue' : 'Aucune notification'}
          description="Les confirmations et informations importantes apparaîtront ici."
        />
      ) : (
        <div className="divide-y divide-light-outline-variant rounded-xl border border-light-outline-variant bg-light-surface-container-low dark:divide-dark-outline-variant dark:border-dark-outline-variant dark:bg-dark-surface-container">
          {visible.map((item) => (
            <article key={item.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!item.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-green" aria-label="Non lu" />}
                  <h2 className="text-sm font-semibold">{item.title}</h2>
                </div>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant sm:text-sm">{item.message}</p>
                <time className="block text-[11px] text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80">
                  {formatDateTimeFr(item.createdAt)}
                </time>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markRead.mutate(item.id)}
                    disabled={markRead.isPending}
                    className="rounded-lg border border-light-outline-variant px-3 py-1.5 text-xs font-medium hover:border-light-primary disabled:opacity-60 dark:border-dark-outline-variant"
                  >
                    Marquer lu
                  </button>
                )}
                {item.actionTo && (
                  <Link
                    to={item.actionTo}
                    onClick={() => { if (!item.read) markRead.mutate(item.id); }}
                    className="rounded-lg bg-light-primary px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90 dark:bg-dark-primary"
                  >
                    Ouvrir
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
