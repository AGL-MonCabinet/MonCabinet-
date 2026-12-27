import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Search } from 'lucide-react';
import { apiFetch, ApiClientError } from '../../lib/api';
import { formatDateFr, formatTimeShort } from '../../lib/format';
import { PatientAdminDetail, RendezVous } from '../../types/api';
import { RdvStatusBadge } from '../../components/ui/Badge';
import { EmptyState, Skeleton } from '../../components/ui/DataFeedback';
import { UserAvatar } from '../../components/ui/UserAvatar';
import { ConfirmDialog } from '../../components/ui/Modal';
import { toast } from '../../stores/toastStore';
import { SpotlightCard } from '../../components/patient/SpotlightCard';

export const PatientAppointmentsPage: React.FC = () => {
  const [tab, setTab] = useState<'upcoming' | 'past' | 'canceled'>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<RendezVous | null>(null);
  const queryClient = useQueryClient();

  const { data: detail, isLoading } = useQuery({
    queryKey: ['patient-space'],
    queryFn: () => apiFetch<PatientAdminDetail>('/api/patient/mon-espace'),
  });

  const cancelMutation = useMutation({
    mutationFn: (rdvId: number) => apiFetch(`/api/agenda/rendez-vous/${rdvId}/annuler`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-space'] });
      setCancelTarget(null);
      toast.success('Rendez-vous annulé', 'Le créneau a été libéré.');
    },
    onError: (err) => {
      toast.error('Annulation impossible', err instanceof ApiClientError ? err.message : 'Erreur serveur.');
    },
  });

  if (isLoading || !detail) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const upcoming = detail.rendezVous.filter(
    (r) => r.statut === 'PLANIFIE' || r.statut === 'ARRIVE' || r.statut === 'EN_RETARD'
  );
  const past = detail.rendezVous.filter((r) => r.statut === 'TERMINE' || r.statut === 'EN_CONSULTATION');
  const canceled = detail.rendezVous.filter((r) => r.statut === 'ANNULE');
  const nextRdv = upcoming[0];
  const visibleList = tab === 'upcoming' ? upcoming : tab === 'past' ? past : canceled;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold">Mes rendez-vous</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Consultez vos prochains créneaux ou gérez vos réservations.
          </p>
        </div>
        <Link
          to="/patient/recherche"
          className="inline-flex items-center gap-2 rounded-lg bg-[#1B787B] hover:bg-[#166366] px-4 py-2 text-sm font-medium text-white transition-colors"
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          Prendre un rendez-vous
        </Link>
      </div>

      {nextRdv && (
        <SpotlightCard className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <UserAvatar id={nextRdv.praticienId} name={nextRdv.praticienNomComplet} size="lg" />
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1B787B] dark:bg-[#76dcb4]" aria-hidden="true" />
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">Prochain rendez-vous</span>
                  {detail.patient.rappelSmsActif && <span>· Rappel SMS actif</span>}
                </div>
                <h2 className="font-headline text-xl font-semibold tabular-nums">
                  {formatDateFr(nextRdv.dateRdv)} à {formatTimeShort(nextRdv.heureDebut)}
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  <Link to={`/patient/medecins/${nextRdv.praticienId}`} className="font-medium text-zinc-950 dark:text-zinc-100 hover:underline">
                    {nextRdv.praticienNomComplet}
                  </Link>{' '}
                  · {nextRdv.praticienSpecialite} · {nextRdv.motifLibelle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/patient/reserver?praticienId=${nextRdv.praticienId}`}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 text-xs font-medium hover:border-zinc-400 transition-colors"
              >
                Reprogrammer
              </Link>
              <button
                type="button"
                onClick={() => setCancelTarget(nextRdv)}
                className="rounded-lg px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                Annuler
              </button>
            </div>
          </div>
        </SpotlightCard>
      )}

      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div role="tablist" aria-label="Filtrer mes rendez-vous" className="flex items-center gap-4">
            {[
              { id: 'upcoming', label: `À venir (${upcoming.length})` },
              { id: 'past', label: `Passés (${past.length})` },
              { id: 'canceled', label: `Annulés (${canceled.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`pb-2 text-sm border-b-2 transition-colors ${
                  tab === t.id
                    ? 'border-[#1B787B] text-zinc-950 dark:text-white font-semibold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Link to="/patient/historique" className="text-xs font-medium text-[#1B787B] hover:underline dark:text-[#2F8A8D]">
            Historique détaillé →
          </Link>
        </div>

        {visibleList.length === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title="Aucun rendez-vous dans cette catégorie"
            description="Recherchez un médecin ou une clinique pour planifier votre prochaine consultation."
            action={
              <Link
                to="/patient/recherche"
                className="inline-flex items-center rounded-lg bg-[#1B787B] px-4 py-2 text-xs font-medium text-white"
              >
                Rechercher un médecin
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {visibleList.map((r) => (
              <div key={r.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar id={r.praticienId} name={r.praticienNomComplet} size="md" />
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        {formatDateFr(r.dateRdv)} · {formatTimeShort(r.heureDebut)}
                      </span>
                      <RdvStatusBadge statut={r.statut} />
                    </div>
                    <p className="text-sm text-zinc-800 dark:text-zinc-200">
                      <Link to={`/patient/medecins/${r.praticienId}`} className="font-medium hover:underline">
                        {r.praticienNomComplet}
                      </Link>{' '}
                      <span className="text-zinc-500">· {r.praticienSpecialite} · {r.motifLibelle}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {r.statut === 'PLANIFIE' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(r)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:border-red-300"
                    >
                      Annuler
                    </button>
                  )}
                  <Link
                    to={`/patient/medecins/${r.praticienId}`}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium hover:border-zinc-400"
                  >
                    Fiche médecin
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
        title="Annuler ce rendez-vous ?"
        message={
          cancelTarget
            ? `Confirmez-vous l'annulation du rendez-vous du ${formatDateFr(cancelTarget.dateRdv)} à ${formatTimeShort(cancelTarget.heureDebut)} avec ${cancelTarget.praticienNomComplet} ?`
            : ''
        }
        confirmLabel="Oui, annuler"
        danger
        loading={cancelMutation.isPending}
      />
    </div>
  );
};
