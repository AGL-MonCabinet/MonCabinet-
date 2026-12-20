import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, Clock, Heart, MapPin, Phone, Star } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatFcfa, formatTimeShort } from '../../lib/format';
import { formatSlotDayLabel, getDoctorHighlights } from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { toast } from '../../stores/toastStore';
import { PublicDoctorDetail } from '../../types/api';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export const PatientDoctorDetailPage: React.FC = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const numericId = Number(doctorId);

  const favoriteDoctorIds = usePatientStore((s) => s.favoriteDoctorIds);
  const toggleFavoriteDoctor = usePatientStore((s) => s.toggleFavoriteDoctor);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-doctor-detail', numericId],
    queryFn: () => apiFetch<PublicDoctorDetail>(`/api/public/praticiens/${numericId}`),
    enabled: Number.isFinite(numericId) && numericId > 0,
  });

  const [selectedDay, setSelectedDay] = useState<string>('');

  const days = useMemo(() => {
    if (!data?.creneaux) return [];
    return Array.from(new Set(data.creneaux.map((c) => c.dateCreneau))).slice(0, 6);
  }, [data]);

  const activeDay = selectedDay && days.includes(selectedDay) ? selectedDay : days[0] || '';
  const daySlots = useMemo(
    () => (data?.creneaux || []).filter((c) => c.dateCreneau === activeDay),
    [data, activeDay]
  );

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <ErrorState message="Impossible de charger la fiche de ce praticien." onRetry={() => void refetch()} />
      </div>
    );
  }

  const { praticien: doctor, cabinet, motifs } = data;
  const meta = getDoctorHighlights(doctor);
  const isFav = favoriteDoctorIds.includes(doctor.id);
  const initials = `${doctor.prenom.replace(/^Dr\.?\s*/i, '')[0] || 'D'}${doctor.nom[0] || 'M'}`.toUpperCase();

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
            const added = toggleFavoriteDoctor(doctor.id);
            toast.info(
              added ? 'Ajouté aux favoris' : 'Retiré des favoris',
              `${doctor.nomComplet} ${added ? 'enregistré.' : 'retiré.'}`
            );
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 py-1.5 text-xs font-medium hover:border-zinc-400 transition-colors"
        >
          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current text-rose-500' : 'text-zinc-400'}`} aria-hidden="true" />
          {isFav ? 'Enregistré en favori' : 'Ajouter aux favoris'}
        </button>
      </div>

      {/* Header */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-lg font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
              {initials}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{doctor.specialite}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-current text-zinc-700 dark:text-zinc-300" aria-hidden="true" />
                  {meta.rating} ({meta.reviewsCount} avis)
                </span>
                {doctor.numeroOrdre && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{doctor.numeroOrdre}</span>
                  </>
                )}
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-zinc-50">
                {doctor.nomComplet}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                <Link to={`/patient/cliniques/${cabinet.slug}`} className="inline-flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-white underline-offset-2 hover:underline">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {cabinet.nom}
                </Link>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {cabinet.adresse}, {cabinet.commune}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Consultation</span>
            <span className="font-mono text-xl font-semibold tabular-nums">
              {formatFcfa(doctor.tarifConsultationFcfa)}
            </span>
            <Link
              to={`/patient/reserver?cabinet=${encodeURIComponent(cabinet.slug)}&praticienId=${doctor.id}`}
              className="mt-1 inline-flex items-center justify-center rounded-lg bg-[#1B787B] hover:bg-[#166366] px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              Prendre rendez-vous
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-4">
            <h2 className="text-base font-semibold">À propos</h2>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {doctor.bio ||
                `${doctor.nomComplet} exerce au sein de ${cabinet.nom} en ${doctor.specialite.toLowerCase()}.`}
            </p>
            <dl className="grid grid-cols-3 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs">
              <div>
                <dt className="text-zinc-500">Expérience</dt>
                <dd className="mt-0.5 font-medium text-zinc-950 dark:text-zinc-100">{meta.experience}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Langues</dt>
                <dd className="mt-0.5 font-medium text-zinc-950 dark:text-zinc-100">{meta.languages.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Assurances</dt>
                <dd className="mt-0.5 font-medium text-zinc-950 dark:text-zinc-100">{meta.insurances.slice(0, 2).join(', ')}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-3">
            <h2 className="text-base font-semibold">Motifs &amp; Tarifs</h2>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {motifs.map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{m.libelle}</p>
                    <span className="text-xs text-zinc-500">{m.dureeMinutes} min</span>
                  </div>
                  <span className="font-mono tabular-nums font-medium">{formatFcfa(m.tarifFcfa)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-3 text-xs text-zinc-600 dark:text-zinc-400">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">Informations pratiques</h2>
            <div className="flex flex-wrap gap-6 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {cabinet.horaires}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                {cabinet.telephone}
              </span>
            </div>
            <p>Moyens de paiement acceptés : {meta.paymentMethods.join(' · ')}</p>
          </section>
        </div>

        {/* Right: Slots */}
        <aside className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-5 lg:sticky lg:top-24">
          <div>
            <h2 className="text-base font-semibold">Disponibilités</h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Sélectionnez un créneau pour réserver avec {doctor.nomComplet}.
            </p>
          </div>

          {days.length === 0 ? (
            <p className="text-xs text-zinc-500 py-3">
              Aucun créneau ouvert en ligne pour le moment. Contactez le {cabinet.telephone}.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {days.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`rounded-lg px-2 py-2 text-center text-xs transition-colors ${
                      activeDay === day
                        ? 'bg-zinc-900 text-white font-medium dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                    }`}
                  >
                    <span className="block">{formatSlotDayLabel(day)}</span>
                    <span className="block text-[10px] opacity-75">{formatDateFr(day)}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {daySlots.map((slot) => (
                  <Link
                    key={slot.id}
                    to={`/patient/reserver?cabinet=${encodeURIComponent(cabinet.slug)}&praticienId=${doctor.id}&slotId=${slot.id}`}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 py-2 text-center font-mono text-xs tabular-nums hover:border-[#1B787B] hover:text-[#1B787B] dark:hover:border-[#2F8A8D] transition-colors"
                  >
                    {formatTimeShort(slot.heureDebut)}
                  </Link>
                ))}
              </div>
            </>
          )}

          <Link
            to={`/patient/reserver?cabinet=${encodeURIComponent(cabinet.slug)}&praticienId=${doctor.id}`}
            className="w-full inline-flex items-center justify-center rounded-lg bg-[#1B787B] hover:bg-[#166366] px-4 py-2.5 text-sm font-medium text-white transition-colors"
          >
            Réserver un créneau
          </Link>
        </aside>
      </div>
    </div>
  );
};
