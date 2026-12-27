import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, CheckCircle2, Clock, ShieldCheck, Smartphone } from 'lucide-react';
import { apiFetch, ApiClientError } from '../../lib/api';
import { formatDateFr, formatFcfa, formatTimeShort } from '../../lib/format';
import {
  CabinetPortal,
  CabinetSummary,
  CreneauPublic,
  PublicBookingConfirmation,
  SendSmsCodeResponse,
} from '../../types/api';
import { toast } from '../../stores/toastStore';
import CodeSlots, { type CodeSlotsStatus } from '../../components/ui/CodeSlots';

export const BookingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('cabinet') || '';

  const [cabinetSlug, setCabinetSlug] = useState(initialSlug);
  const [praticienId, setPraticienId] = useState<number | ''>(
    searchParams.get('praticienId') ? Number(searchParams.get('praticienId')) : ''
  );
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [motifId, setMotifId] = useState<number | ''>('');
  const [motifLibelle, setMotifLibelle] = useState('');

  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [assuranceNom, setAssuranceNom] = useState('');
  const [rappelSmsActif, setRappelSmsActif] = useState(true);
  const [consentementDonnees, setConsentementDonnees] = useState(false);

  const [codeSent, setCodeSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [codeVerification, setCodeVerification] = useState('');
  const [codeStatus, setCodeStatus] = useState<CodeSlotsStatus>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<PublicBookingConfirmation | null>(null);

  const { data: cabinets = [] } = useQuery({
    queryKey: ['public-cabinets'],
    queryFn: () => apiFetch<CabinetSummary[]>('/api/public/cabinets'),
  });

  const { data: portal } = useQuery({
    queryKey: ['public-portal', cabinetSlug],
    queryFn: () => apiFetch<CabinetPortal>(`/api/public/cabinets/${cabinetSlug}`),
    enabled: !!cabinetSlug,
  });

  const { data: slots = [], isLoading: slotsLoading } = useQuery({
    queryKey: ['public-slots', cabinetSlug, praticienId],
    queryFn: () =>
      apiFetch<CreneauPublic[]>(
        `/api/public/cabinets/${cabinetSlug}/creneaux${praticienId ? `?praticienId=${praticienId}` : ''}`
      ),
    enabled: !!cabinetSlug,
  });

  const availableSlots = useMemo(() => slots.filter((s) => s.placesRestantes > 0 && s.statut === 'OUVERT'), [slots]);

  const sendOtp = async () => {
    if (!telephone.trim()) {
      toast.error('Téléphone requis', 'Saisissez votre numéro de téléphone.');
      return;
    }
    try {
      const res = await apiFetch<SendSmsCodeResponse>(`/api/public/cabinets/${cabinetSlug}/sms-code`, {
        method: 'POST',
        body: JSON.stringify({ telephone, email: email || undefined }),
      });
      setCodeSent(true);
      setCodeStatus('idle');
      setDevCode(res.devCodePreview);
      if (res.devCodePreview) setCodeVerification(res.devCodePreview);
      toast.success('Code généré', res.message);
    } catch (err) {
      toast.error('Erreur', err instanceof ApiClientError ? err.message : 'Impossible de générer le code.');
    }
  };

  const confirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlotId) {
      toast.error('Créneau requis', 'Veuillez sélectionner un horaire disponible.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<PublicBookingConfirmation>(`/api/public/cabinets/${cabinetSlug}/rendez-vous`, {
        method: 'POST',
        body: JSON.stringify({
          creneauId: selectedSlotId,
          motifId: motifId || null,
          motifLibelle,
          nom,
          prenom,
          telephone,
          email,
          assuranceNom: assuranceNom || null,
          rappelSmsActif,
          consentementDonnees,
          codeVerification,
        }),
      });
      setConfirmation(res);
      toast.success('Rendez-vous confirmé !', `Référence : ${res.reference}`);
    } catch (err) {
      if (err instanceof ApiClientError && /code|vérification|verification/i.test(err.message)) {
        setCodeStatus('error');
      }
      toast.error('Réservation impossible', err instanceof ApiClientError ? err.message : 'Erreur serveur.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-8 text-center space-y-5 shadow-card">
          <div className="w-14 h-14 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-headline text-headline-lg">Rendez-vous confirmé</h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Référence <span className="font-mono font-semibold text-light-primary">{confirmation.reference}</span> •{' '}
            {confirmation.cabinetNom}
          </p>

          <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-left grid grid-cols-2 gap-3 text-body-sm">
            <div>
              <span className="text-light-on-surface-variant block">Praticien</span>
              <span className="font-title">{confirmation.praticienNom}</span>
            </div>
            <div>
              <span className="text-light-on-surface-variant block">Date &amp; Heure</span>
              <span className="font-mono font-semibold">
                {formatDateFr(confirmation.dateRdv)} à {formatTimeShort(confirmation.heureDebut)}
              </span>
            </div>
            <div>
              <span className="text-light-on-surface-variant block">Motif</span>
              <span>{confirmation.motifLibelle}</span>
            </div>
            <div>
              <span className="text-light-on-surface-variant block">Patient</span>
              <span>{confirmation.patientNomComplet}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/mes-rendez-vous"
              className="px-5 py-2.5 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Gérer mes rendez-vous
            </Link>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="px-5 py-2.5 rounded-lg border border-light-outline-variant font-label text-label-lg"
            >
              Nouveau rendez-vous
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg">Prendre rendez-vous en ligne</h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Choisissez votre établissement, sélectionnez un créneau disponible et confirmez sans créer de compte préalable.
        </p>
      </div>

      <form onSubmit={confirmBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Cabinet, Practitioner & Slots */}
        <section className="lg:col-span-7 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Établissement</span>
              <select
                value={cabinetSlug}
                onChange={(e) => {
                  setCabinetSlug(e.target.value);
                  setPraticienId('');
                  setSelectedSlotId(null);
                }}
                className="px-3 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                <option value="">Choisir un établissement</option>
                {cabinets.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nom} ({c.commune})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Praticien</span>
              <select
                value={praticienId}
                onChange={(e) => {
                  setPraticienId(e.target.value ? Number(e.target.value) : '');
                  setSelectedSlotId(null);
                }}
                className="px-3 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
              >
                <option value="">Tous les praticiens</option>
                {portal?.praticiens.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nomComplet} — {p.specialite} ({formatFcfa(p.tarifConsultationFcfa)})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Motif de consultation</span>
            <select
              value={motifId}
              onChange={(e) => {
                const id = e.target.value ? Number(e.target.value) : '';
                setMotifId(id);
                const found = portal?.motifs.find((m) => m.id === id);
                if (found) setMotifLibelle(found.libelle);
              }}
              className="px-3 py-2.5 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-md"
            >
              <option value="">Choisir un motif</option>
              {portal?.motifs.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.libelle} ({m.dureeMinutes} min • {formatFcfa(m.tarifFcfa)})
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brand-green" /> Créneaux disponibles ({availableSlots.length})
              </span>
            </div>
            {slotsLoading ? (
              <p className="text-body-sm text-light-on-surface-variant">Chargement des créneaux...</p>
            ) : availableSlots.length === 0 ? (
              <p className="p-4 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high text-body-sm">
                Aucun créneau disponible sur cette période pour ce praticien.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {availableSlots.slice(0, 24).map((slot) => {
                  const selected = selectedSlotId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-2 border-light-primary bg-light-primary-container text-light-on-primary-container dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low hover:border-light-primary'
                      }`}
                    >
                      <span className="font-mono text-mono-md font-semibold block">
                        {formatDateFr(slot.dateCreneau)} • {formatTimeShort(slot.heureDebut)}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block truncate">
                        {slot.praticienNom}
                      </span>
                      <span className="font-label text-label-sm text-brand-green">
                        {slot.placesRestantes} place(s)
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Patient Identity & OTP Verification */}
        <section className="lg:col-span-5 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 space-y-4">
          <h2 className="font-headline text-headline-sm flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-brand-green" /> Vos coordonnées
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Nom *</span>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Koné"
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Prénom *</span>
              <input
                type="text"
                required
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                placeholder="Awa"
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Téléphone (SMS) *</span>
            <div className="flex gap-2">
              <input
                type="tel"
                required
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
              />
              <button
                type="button"
                onClick={sendOtp}
                disabled={!cabinetSlug || !telephone.trim()}
                className="px-3 py-2 rounded-lg bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0 flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Smartphone className="w-4 h-4" />
                Code SMS
              </button>
            </div>
          </label>

          {codeSent && (
            <div className="p-3 rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container text-body-sm space-y-2.5">
              {devCode && (
                <p>
                  Mode démo — Code généré : <strong className="font-mono">{devCode}</strong>
                </p>
              )}
              <div className="flex flex-col items-start gap-1.5">
                <span className="font-label text-label-sm">Code de vérification à 6 chiffres</span>
                <CodeSlots
                  length={6}
                  value={codeVerification}
                  status={codeStatus}
                  onChange={(nextCode) => {
                    setCodeVerification(nextCode);
                    setCodeStatus('idle');
                  }}
                  slotSize={46}
                  gap={6}
                  radius={12}
                  bounce={0.2}
                  settle={0.3}
                  rise={8}
                  cascade={20}
                  mask={false}
                  caret
                  outcome="accept"
                  disabled={submitting}
                  autoFocus={!devCode}
                  ariaLabel="Code de vérification SMS à 6 chiffres"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Email *</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="awa@exemple.ci"
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Assurance (optionnel)</span>
              <input
                type="text"
                value={assuranceNom}
                onChange={(e) => setAssuranceNom(e.target.value)}
                placeholder="MUGEF-CI, NSIA..."
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 text-body-sm cursor-pointer">
            <input
              type="checkbox"
              checked={rappelSmsActif}
              onChange={(e) => setRappelSmsActif(e.target.checked)}
              className="rounded text-light-primary"
            />
            <span>Recevoir les rappels SMS avant la consultation</span>
          </label>

          <label className="flex items-start gap-2 text-body-sm cursor-pointer">
            <input
              type="checkbox"
              required
              checked={consentementDonnees}
              onChange={(e) => setConsentementDonnees(e.target.checked)}
              className="rounded text-light-primary mt-0.5"
            />
            <span>
              J&apos;accepte le traitement sécurisé de mes données de rendez-vous conformément à la Loi n° 2013-450.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || !codeSent || !cabinetSlug || !motifId}
            className="w-full py-3 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{submitting ? 'Validation...' : 'Confirmer le rendez-vous'}</span>
          </button>
        </section>
      </form>
    </div>
  );
};
