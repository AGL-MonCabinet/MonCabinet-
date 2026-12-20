import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Clock, Heart, Mail, MapPin, Phone } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa, formatTimeShort } from '../../lib/format';
import { formatSlotDayLabel } from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { toast } from '../../stores/toastStore';
import { CabinetPortal, CreneauPublic } from '../../types/api';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { SpotlightCard } from '../../components/patient/SpotlightCard';

export const PatientClinicDetailPage: React.FC = () => {
  const { slug = 'horizon-abidjan' } = useParams();
  const navigate = useNavigate();

  const favoriteClinicSlugs = usePatientStore((s) => s.favoriteClinicSlugs);
  const toggleFavoriteClinic = usePatientStore((s) => s.toggleFavoriteClinic);

  const { data: portal, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-portal', slug],
    queryFn: () => apiFetch<CabinetPortal>(`/api/public/cabinets/${slug}`),
    enabled: Boolean(slug),
  });

  const { data: slots = [] } = useQuery({
    queryKey: ['public-slots', slug],
    queryFn: () => apiFetch<CreneauPublic[]>(`/api/public/cabinets/${slug}/creneaux`),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (isError || !portal) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <ErrorState message="Impossible de charger la fiche de cet établissement." onRetry={() => void refetch()} />
      </div>
    );
  }

  const { cabinet, praticiens, motifs, tarifs } = portal;
  const isFav = favoriteClinicSlugs.includes(cabinet.slug);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Retour
        </button>
        <button
          type="button"
          onClick={() => {
            const added = toggleFavoriteClinic(cabinet.slug);
            toast.info(
              added ? 'Clinique enregistrée' : 'Clinique retirée',
              `${cabinet.nom} ${added ? 'ajoutée.' : 'retirée.'}`
            );
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium hover:border-zinc-400 transition-colors"
        >
          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current text-rose-500' : 'text-zinc-400'}`} aria-hidden="true" />
          {isFav ? 'Établissement favori' : 'Ajouter aux favoris'}
        </button>
      </div>

      {/* Header */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Établissement de santé vérifié
            </span>
            <h1 className="font-headline text-2xl sm:text-3xl font-semibold">{cabinet.nom}</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{cabinet.slogan}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {cabinet.adresse}, {cabinet.commune}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {cabinet.horaires}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                {cabinet.telephone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                {cabinet.email}
              </span>
            </div>
          </div>

          <Link
            to={`/patient/reserver?cabinet=${encodeURIComponent(cabinet.slug)}`}
            className="inline-flex items-center justify-center rounded-lg bg-[#1B787B] hover:bg-[#166366] px-5 py-2.5 text-sm font-medium text-white shrink-0 transition-colors"
          >
            Prendre rendez-vous
          </Link>
        </div>
      </section>

      {/* Team */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">
          Équipe médicale ({praticiens.length} praticien{praticiens.length > 1 ? 's' : ''})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {praticiens.map((p) => {
            const pSlots = slots.filter((s) => s.praticienId === p.id && s.placesRestantes > 0 && s.statut === 'OUVERT').slice(0, 4);
            return (
              <SpotlightCard key={p.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">{p.specialite}</span>
                      <Link
                        to={`/patient/medecins/${p.id}`}
                        className="mt-0.5 block text-base font-semibold hover:text-[#1B787B] dark:hover:text-[#2F8A8D] transition-colors"
                      >
                        {p.nomComplet}
                      </Link>
                    </div>
                    <span className="font-mono text-sm font-medium tabular-nums">{formatFcfa(p.tarifConsultationFcfa)}</span>
                  </div>

                  {p.bio && (
                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {p.bio}
                    </p>
                  )}

                  {pSlots.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pSlots.map((slot) => (
                        <Link
                          key={slot.id}
                          to={`/patient/reserver?cabinet=${encodeURIComponent(cabinet.slug)}&praticienId=${p.id}&slotId=${slot.id}`}
                          className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs font-mono hover:border-[#1B787B] hover:text-[#1B787B] transition-colors"
                        >
                          {formatSlotDayLabel(slot.dateCreneau)} · {formatTimeShort(slot.heureDebut)}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
                  <Link
                    to={`/patient/medecins/${p.id}`}
                    className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                  >
                    Voir le profil
                  </Link>
                  <Link
                    to={`/patient/reserver?cabinet=${encodeURIComponent(cabinet.slug)}&praticienId=${p.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#1B787B] hover:underline dark:text-[#2F8A8D]"
                  >
                    Réserver <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Motifs & Tarifs */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-3">
          <h2 className="text-base font-semibold">Consultations proposées</h2>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {motifs.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-sm">
                <span>
                  {m.libelle} <span className="text-xs text-zinc-500">({m.dureeMinutes} min)</span>
                </span>
                <span className="font-mono tabular-nums font-medium">{formatFcfa(m.tarifFcfa)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-3">
          <h2 className="text-base font-semibold">Actes &amp; Tarifs</h2>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {tarifs.map((t) => (
              <div key={t.id} className="py-2.5 flex items-center justify-between text-sm">
                <span>{t.libelle}</span>
                <span className="font-mono tabular-nums font-medium">{formatFcfa(t.tarifFcfa)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
