import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { apiFetch, ApiClientError } from '../../lib/api';
import { formatDateFr, formatFcfa, formatTimeShort } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import { usePatientStore } from '../../stores/patientStore';
import {
  CabinetPortal,
  CabinetSummary,
  CreneauPublic,
  PublicBookingConfirmation,
} from '../../types/api';
import { toast } from '../../stores/toastStore';
import { Skeleton } from '../../components/ui/DataFeedback';
import { MedicalSlotPicker } from '../../components/patient/MedicalSlotPicker';

export const PatientBookingPage: React.FC = () => {
  const [params] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const addNotification = usePatientStore((s) => s.addNotification);
  const queryClient = useQueryClient();

  const initialCabinet = params.get('cabinet') || user?.cabinetSlug || 'horizon-abidjan';
  const initialPraticienId = params.get('praticienId') ? Number(params.get('praticienId')) : '';
  const initialSlotId = params.get('slotId') ? Number(params.get('slotId')) : null;

  const [cabinetSlug, setCabinetSlug] = useState(initialCabinet);
  const [selectedPraticienId, setSelectedPraticienId] = useState<number | ''>(initialPraticienId);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(initialSlotId);
  const [motifId, setMotifId] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [rappelSmsActif, setRappelSmsActif] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<PublicBookingConfirmation | null>(null);
  const [cabinetMismatchWarning, setCabinetMismatchWarning] = useState(false);

  const { data: cabinets = [] } = useQuery({
    queryKey: ['public-cabinets'],
    queryFn: () => apiFetch<CabinetSummary[]>('/api/public/cabinets'),
  });

  const { data: portal, isLoading: portalLoading } = useQuery({
    queryKey: ['public-portal', cabinetSlug],
    queryFn: () => apiFetch<CabinetPortal>(`/api/public/cabinets/${cabinetSlug}`),
    enabled: Boolean(cabinetSlug),
  });

  const activePractitioner = useMemo(() => {
    if (!portal?.praticiens.length) return undefined;
    if (selectedPraticienId) {
      return portal.praticiens.find((p) => p.id === selectedPraticienId) || portal.praticiens[0];
    }
    return portal.praticiens[0];
  }, [portal, selectedPraticienId]);

  const activeMotif = useMemo(() => {
    if (!portal?.motifs.length) return undefined;
    if (motifId) {
      return portal.motifs.find((m) => m.id === motifId) || portal.motifs[0];
    }
    return portal.motifs[0];
  }, [portal, motifId]);

  const {
    data: slots = [],
    isLoading: slotsLoading,
    isError: slotsError,
    refetch: refetchSlots,
  } = useQuery({
    queryKey: ['public-slots', cabinetSlug, activePractitioner?.id],
    queryFn: () =>
      apiFetch<CreneauPublic[]>(
        `/api/public/cabinets/${cabinetSlug}/creneaux${activePractitioner ? `?praticienId=${activePractitioner.id}` : ''}`
      ),
    enabled: Boolean(cabinetSlug && activePractitioner),
  });

  const openSlots = useMemo(
    () => slots.filter((s) => s.placesRestantes > 0 && s.statut === 'OUVERT'),
    [slots]
  );

  useEffect(() => {
    if (initialSlotId && openSlots.length > 0) {
      const preselected = openSlots.find((s) => s.id === initialSlotId);
      if (preselected) {
        setSelectedDate(preselected.dateCreneau);
        setSelectedSlotId(preselected.id);
      }
    }
  }, [initialSlotId, openSlots]);

  const selectedSlot = useMemo(
    () => openSlots.find((s) => s.id === selectedSlotId) || null,
    [openSlots, selectedSlotId]
  );

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !activeMotif || !user || !cabinetSlug) {
      toast.error('Sélection incomplète', 'Choisissez un praticien, une date et un créneau.');
      return;
    }
    setSubmitting(true);
    setCabinetMismatchWarning(false);
    try {
      const result = await apiFetch<PublicBookingConfirmation>(
        `/api/public/cabinets/${cabinetSlug}/rendez-vous`,
        {
          method: 'POST',
          body: JSON.stringify({
            creneauId: selectedSlot.id,
            motifId: activeMotif.id,
            motifLibelle: activeMotif.libelle,
            nom: user.nom,
            prenom: user.prenom,
            telephone: user.telephone,
            email: user.email,
            rappelSmsActif,
            consentementDonnees: true,
            notes: notes.trim() || undefined,
          }),
        }
      );

      setConfirmation(result);
      queryClient.invalidateQueries({ queryKey: ['patient-space'] });
      queryClient.invalidateQueries({ queryKey: ['public-slots', cabinetSlug] });
      addNotification({
        title: 'Rendez-vous confirmé',
        message: `${formatDateFr(selectedSlot.dateCreneau)} à ${formatTimeShort(selectedSlot.heureDebut)} avec ${activePractitioner?.nomComplet || 'votre praticien'}.`,
        category: 'rdv',
        actionTo: '/patient/rendez-vous',
      });
      toast.success(
        'Rendez-vous confirmé',
        `${formatDateFr(selectedSlot.dateCreneau)} à ${formatTimeShort(selectedSlot.heureDebut)}`
      );
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'PATIENT_CABINET_MISMATCH') {
        setCabinetMismatchWarning(true);
        toast.error(
          'Session cabinet requise',
          'Votre session SMS actuelle est rattachée à un autre cabinet.'
        );
      } else {
        toast.error('Impossible de réserver', err instanceof ApiClientError ? err.message : 'Erreur serveur.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center space-y-6">
          <CheckCircle2 className="w-10 h-10 text-[#1B787B] mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-xs font-mono text-zinc-500">Référence {confirmation.reference}</p>
            <h1 className="font-headline text-2xl font-semibold">Rendez-vous confirmé</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {confirmation.smsMessageInfo || 'Votre créneau est réservé.'}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-y border-zinc-100 dark:border-zinc-800 py-4 text-left text-sm">
            <div>
              <dt className="text-xs text-zinc-500">Praticien</dt>
              <dd className="font-medium mt-0.5">{confirmation.praticienNom}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Date &amp; heure</dt>
              <dd className="font-mono font-medium mt-0.5">
                {formatDateFr(confirmation.dateRdv)} · {formatTimeShort(confirmation.heureDebut)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Établissement</dt>
              <dd className="font-medium mt-0.5">{confirmation.cabinetNom}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Motif</dt>
              <dd className="font-medium mt-0.5">{confirmation.motifLibelle}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/patient/rendez-vous"
              className="rounded-lg bg-[#1B787B] hover:bg-[#166366] px-5 py-2.5 text-sm font-medium text-white transition-colors"
            >
              Voir mes rendez-vous
            </Link>
            <Link
              to="/patient"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-5 py-2.5 text-sm font-medium hover:border-zinc-400 transition-colors"
            >
              Retour à la recherche
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <Link
          to="/patient/recherche"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Retour à la recherche
        </Link>
        <h1 className="mt-1 font-headline text-2xl font-semibold">Prendre rendez-vous</h1>
      </div>

      {cabinetMismatchWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#111113] p-4 text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span>
            Votre session SMS est liée à <strong>{user?.cabinetNom}</strong>. Validez par SMS pour réserver dans cet autre établissement.
          </span>
          <Link
            to={`/espace-patient-acces?cabinet=${encodeURIComponent(cabinetSlug)}`}
            className="rounded-lg bg-[#1B787B] px-3.5 py-1.5 text-xs font-medium text-white"
          >
            Valider par SMS
          </Link>
        </div>
      )}

      {portalLoading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1 */}
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                1. Établissement, médecin &amp; motif
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-zinc-500">Établissement</span>
                  <select
                    value={cabinetSlug}
                    onChange={(e) => {
                      setCabinetSlug(e.target.value);
                      setSelectedPraticienId('');
                      setSelectedSlotId(null);
                      setMotifId('');
                    }}
                    className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm dark:[color-scheme:dark]"
                  >
                    {cabinets.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.nom} ({c.commune})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs text-zinc-500">Médecin</span>
                  <select
                    value={activePractitioner?.id || ''}
                    onChange={(e) => {
                      setSelectedPraticienId(Number(e.target.value));
                      setSelectedSlotId(null);
                    }}
                    className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm dark:[color-scheme:dark]"
                  >
                    {portal?.praticiens.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nomComplet} — {p.specialite}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-500">Motif de consultation</span>
                <select
                  value={activeMotif?.id || ''}
                  onChange={(e) => setMotifId(Number(e.target.value))}
                  className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 text-sm dark:[color-scheme:dark]"
                >
                  {portal?.motifs.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.libelle} ({m.dureeMinutes} min · {formatFcfa(m.tarifFcfa)})
                    </option>
                  ))}
                </select>
              </label>
            </section>

            {/* Step 2 */}
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                2. Date et horaire
              </h2>

              <MedicalSlotPicker
                slots={slots}
                selectedDate={selectedDate}
                selectedSlotId={selectedSlotId}
                onDateChange={setSelectedDate}
                onSlotChange={setSelectedSlotId}
                loading={slotsLoading}
                error={
                  slotsError
                    ? 'Les créneaux n’ont pas pu être récupérés. Vérifiez votre connexion puis réessayez.'
                    : undefined
                }
                onRetry={() => refetchSlots()}
              />
            </section>

            {/* Step 3 */}
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                3. Précisions &amp; Rappel
              </h2>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-zinc-500">Note pour le praticien (optionnel)</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Symptômes ou informations utiles..."
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent px-3 py-2 text-sm focus:border-[#1B787B] focus:outline-none"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs sm:text-sm cursor-pointer">
                <span className="text-zinc-700 dark:text-zinc-300">Recevoir un rappel SMS avant le rendez-vous</span>
                <input
                  type="checkbox"
                  checked={rappelSmsActif}
                  onChange={(e) => setRappelSmsActif(e.target.checked)}
                  className="h-4 w-4 accent-[#1B787B]"
                />
              </label>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold">Récapitulatif</h2>

            {activePractitioner && (
              <div className="pb-4 border-b border-zinc-100 dark:border-zinc-800">
                <p className="font-semibold text-sm">{activePractitioner.nomComplet}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{activePractitioner.specialite}</p>
              </div>
            )}

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Établissement</dt>
                <dd className="text-right font-medium">{portal?.cabinet.nom}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Créneau</dt>
                <dd className="text-right font-mono font-medium">
                  {selectedSlot
                    ? `${formatDateFr(selectedSlot.dateCreneau)} · ${formatTimeShort(selectedSlot.heureDebut)}`
                    : 'Non sélectionné'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Motif</dt>
                <dd className="text-right">{activeMotif?.libelle || '—'}</dd>
              </div>
              <div className="flex justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <dt className="text-zinc-500">Tarif estimé</dt>
                <dd className="text-right font-mono font-semibold tabular-nums">
                  {formatFcfa(activeMotif?.tarifFcfa || activePractitioner?.tarifConsultationFcfa || 15000)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={!selectedSlot || !activeMotif || submitting}
              className="w-full rounded-lg bg-[#1B787B] hover:bg-[#166366] disabled:opacity-50 px-4 py-3 text-sm font-medium text-white transition-colors"
            >
              {submitting
                ? 'Confirmation...'
                : selectedSlot
                  ? `Confirmer le ${formatDateFr(selectedSlot.dateCreneau)} à ${formatTimeShort(selectedSlot.heureDebut)}`
                  : 'Sélectionnez un créneau'}
            </button>
          </aside>
        </form>
      )}
    </div>
  );
};
