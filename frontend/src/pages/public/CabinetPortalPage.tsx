import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import { CabinetPortal } from '../../types/api';
import { Skeleton } from '../../components/ui/DataFeedback';
import { UserAvatar } from '../../components/ui/UserAvatar';
import { SpotlightCard } from '../../components/patient/SpotlightCard';

export const CabinetPortalPage: React.FC = () => {
  const { slug = 'horizon-abidjan' } = useParams();

  const { data: portal, isLoading } = useQuery({
    queryKey: ['public-portal', slug],
    queryFn: () => apiFetch<CabinetPortal>(`/api/public/cabinets/${slug}`),
  });

  if (isLoading || !portal) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
        <Skeleton className="h-52 rounded-2xl" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    );
  }

  const teamGridClass =
    portal.praticiens.length <= 2
      ? 'grid grid-cols-1 gap-5 md:grid-cols-2 auto-rows-fr'
      : 'grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 auto-rows-fr';

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
      {/* Back navigation */}
      <Link
        to="/#etablissements-partenaires"
        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1B787B] hover:text-[#1B787B] dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-[#76dcb4] dark:hover:text-[#76dcb4]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Retour à la carte
      </Link>

      {/* Establishment Hero Card */}
      <SpotlightCard className="p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1B787B]/20 bg-[#1B787B]/10 px-3 py-1 text-xs font-semibold text-[#1B787B] dark:border-[#76dcb4]/25 dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Établissement vérifié
            </span>

            <div className="space-y-2">
              <h1
                className="font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                {portal.cabinet.nom}
              </h1>
              {portal.cabinet.slogan && (
                <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
                  {portal.cabinet.slogan}
                </p>
              )}
            </div>
          </div>

          <Link
            to={`/reserver?cabinet=${encodeURIComponent(portal.cabinet.slug)}`}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#1B787B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#166366] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6] lg:self-center"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Prendre rendez-vous
          </Link>
        </div>

        {/* Concentric inset metadata strip */}
        <div className="mt-7 grid grid-cols-1 gap-3 rounded-xl bg-zinc-50/90 p-4 text-xs text-zinc-700 dark:bg-white/[0.03] dark:text-zinc-300 sm:grid-cols-3 sm:gap-4">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
            <span>
              <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Adresse</span>
              {portal.cabinet.adresse}, {portal.cabinet.commune}
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
            <span>
              <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Téléphone</span>
              <span className="font-mono tabular-nums">{portal.cabinet.telephone}</span>
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
            <span>
              <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Horaires</span>
              {portal.cabinet.horaires}
            </span>
          </div>
        </div>
      </SpotlightCard>

      {/* Medical Team */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            Équipe médicale
          </h2>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {portal.praticiens.length} praticien{portal.praticiens.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className={teamGridClass}>
          {portal.praticiens.map((p) => (
            <SpotlightCard key={p.id} className="h-full p-5 sm:p-6">
              <div className="flex flex-1 flex-col gap-4">
                <div className="flex items-start gap-3.5">
                  <UserAvatar id={p.id} name={p.nomComplet} size="lg" />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      {p.nomComplet}
                    </h3>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1B787B] dark:text-[#76dcb4]">
                      <Stethoscope className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{p.specialite}</span>
                    </p>
                  </div>
                </div>

                {p.bio && (
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {p.bio}
                  </p>
                )}
              </div>

              <div className="mt-auto flex items-center justify-between pt-5">
                <div>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">Consultation</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                    {formatFcfa(p.tarifConsultationFcfa)}
                  </span>
                </div>
                <Link
                  to={`/reserver?cabinet=${encodeURIComponent(portal.cabinet.slug)}&praticienId=${p.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B787B]/10 px-3.5 py-2 text-xs font-semibold text-[#1B787B] transition-colors hover:bg-[#1B787B] hover:text-white dark:bg-[#76dcb4]/10 dark:text-[#76dcb4] dark:hover:bg-[#76dcb4] dark:hover:text-[#07110d]"
                >
                  Réserver
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Motifs & Tarifs */}
      {portal.motifs && portal.motifs.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
            Motifs de consultation
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {portal.motifs.map((motif) => (
              <div
                key={motif.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-[#111113]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-950 dark:text-zinc-100">
                    {motif.libelle}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {motif.dureeMinutes} min
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#1B787B] dark:text-[#76dcb4]">
                  {formatFcfa(motif.tarifFcfa)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
