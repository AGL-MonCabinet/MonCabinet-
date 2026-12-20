import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { formatDateTimeFr } from '../../lib/format';
import { usePatientStore } from '../../stores/patientStore';
import { EmptyState } from '../../components/ui/DataFeedback';

export const PatientNotificationsPage: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const notifications = usePatientStore((s) => s.notifications);
  const markNotificationRead = usePatientStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = usePatientStore((s) => s.markAllNotificationsRead);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold">Notifications</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Rappels de rendez-vous, confirmations et disponibilité de vos documents.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium hover:border-zinc-400"
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Tout marquer comme lu
          </button>
        )}
      </div>

      <div className="flex items-center gap-4 border-b border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`pb-2.5 text-sm border-b-2 transition-colors ${
            filter === 'all'
              ? 'border-[#1B787B] text-zinc-950 dark:text-white font-semibold'
              : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
          }`}
        >
          Toutes ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`pb-2.5 text-sm border-b-2 transition-colors ${
            filter === 'unread'
              ? 'border-[#1B787B] text-zinc-950 dark:text-white font-semibold'
              : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
          }`}
        >
          Non lues ({unreadCount})
        </button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-5 h-5" />}
          title="Aucune notification non lue"
          description="Vous êtes à jour sur tous vos rendez-vous et documents médicaux."
        />
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] divide-y divide-zinc-100 dark:divide-zinc-800">
          {visible.map((item) => (
            <article
              key={item.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!item.read && (
                    <span className="h-2 w-2 rounded-full bg-[#1B787B] shrink-0" aria-label="Non lu" />
                  )}
                  <h2 className="text-sm font-semibold">{item.title}</h2>
                </div>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">{item.message}</p>
                <span className="block text-[11px] font-mono text-zinc-400">{formatDateTimeFr(item.createdAt)}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(item.id)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium hover:border-zinc-400"
                  >
                    Marquer lu
                  </button>
                )}
                {item.actionTo && (
                  <Link
                    to={item.actionTo}
                    onClick={() => markNotificationRead(item.id)}
                    className="rounded-lg bg-[#1B787B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#166366]"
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
