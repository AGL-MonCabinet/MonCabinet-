import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { AppNotification } from '../../types/api';
import { formatDateTimeFr } from '../../lib/format';

interface NotificationBellProps {
  userId: number;
  notificationsPath: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ userId, notificationsPath }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const queryKey = ['notifications', userId];
  const unreadCountKey = ['notifications-unread-count', userId];
  const { data: notifications = [], isError, isLoading } = useQuery({
    queryKey,
    queryFn: () => apiFetch<AppNotification[]>('/api/notifications'),
    staleTime: 30_000,
  });
  const { data: unreadCountResponse } = useQuery({
    queryKey: unreadCountKey,
    queryFn: () => apiFetch<{ count: number }>('/api/notifications/unread-count'),
    staleTime: 30_000,
  });
  const markRead = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadCountKey });
    },
  });
  const markAllRead = useMutation({
    mutationFn: () => apiFetch('/api/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: unreadCountKey });
    },
  });
  const unreadCount = unreadCountResponse?.count ?? notifications.filter((item) => !item.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={unreadCount ? `Notifications, ${unreadCount} non lue(s)` : 'Notifications'}
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-light-on-surface-variant transition-colors hover:bg-light-surface-container dark:text-dark-on-surface-variant dark:hover:bg-dark-surface-container-high"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-brand-green px-1 text-center text-[10px] leading-4 text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <section
          aria-label="Notifications récentes"
          className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-low shadow-float dark:border-dark-outline-variant dark:bg-dark-surface-container"
        >
          <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant px-4 py-3 dark:border-dark-outline-variant">
            <div>
              <h2 className="font-label text-label-md">Notifications</h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {unreadCount ? `${unreadCount} non lue(s)` : 'Vous êtes à jour'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="inline-flex items-center gap-1 text-xs text-light-primary hover:underline dark:text-dark-primary"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tout lire
              </button>
            )}
          </div>
          {(markRead.isError || markAllRead.isError) && (
            <p role="alert" className="border-b border-error/20 px-4 py-2 text-xs text-error">
              Impossible de mettre à jour la notification. Réessayez.
            </p>
          )}
          <div className="max-h-80 overflow-y-auto">
            {isLoading ? (
              <p className="px-4 py-6 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chargement des notifications…</p>
            ) : isError ? (
              <p role="alert" className="px-4 py-6 text-sm text-error">Impossible de charger les notifications.</p>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-6 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Aucune notification pour le moment.</p>
            ) : (
              notifications.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={item.actionTo || notificationsPath}
                  onClick={() => {
                    setOpen(false);
                    if (!item.read) markRead.mutate(item.id);
                  }}
                  className="block border-b border-light-outline-variant/70 px-4 py-3 last:border-0 hover:bg-light-surface-container dark:border-dark-outline-variant/70 dark:hover:bg-dark-surface-container-high"
                >
                  <div className="flex items-start gap-2">
                    {!item.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-green" aria-label="Non lu" />}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">{item.message}</p>
                      <time className="mt-1 block text-[11px] text-light-on-surface-variant/80 dark:text-dark-on-surface-variant/80">
                        {formatDateTimeFr(item.createdAt)}
                      </time>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
          <Link
            to={notificationsPath}
            onClick={() => setOpen(false)}
            className="block border-t border-light-outline-variant px-4 py-2.5 text-center text-sm font-medium text-light-primary hover:bg-light-surface-container dark:border-dark-outline-variant dark:text-dark-primary dark:hover:bg-dark-surface-container-high"
          >
            Toutes les notifications
          </Link>
        </section>
      )}
    </div>
  );
};
