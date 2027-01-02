import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2 } from 'lucide-react';
import DotField from '../../components/ui/DotField';
import { apiFetch, ApiClientError } from '../../lib/api';
import { saveTrackingToken } from '../../lib/trackingToken';
import { useThemeStore } from '../../stores/themeStore';
import { CabinetDossierDetail, TypePromoteur } from '../../types/api';
import { toast } from '../../stores/toastStore';

const STEPS = [
  { id: 1, num: '01', label: 'Responsable' },
  { id: 2, num: '02', label: 'Cabinet' },
  { id: 3, num: '03', label: 'Juridique' },
  { id: 4, num: '04', label: 'Documents' },
  { id: 5, num: '05', label: 'Récapitulatif' },
  { id: 6, num: '06', label: 'Confirmation' },
];
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const stepSectionClass =
  'flex flex-col gap-5';

export const CabinetRegistrationPage: React.FC = () => {
  const resolvedTheme = useThemeStore((state) => state.resolved);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdDossier, setCreatedDossier] = useState<CabinetDossierDetail | null>(null);
  const [certified, setCertified] = useState(false);
  const [files, setFiles] = useState<Record<string, File>>({});

  const [form, setForm] = useState({
    responsableNom: '',
    responsablePrenom: '',
    responsableEmail: '',
    responsableTelephone: '',
    cabinetNom: '',
    typeEtablissement: '',
    specialitePrincipale: '',
    adresse: '',
    commune: '',
    ville: '',
    telephonePro: '',
    emailPro: '',
    responsableMedicoLegal: '',
    dateCreationEtablissement: '',
    typePromoteur: 'MORALE' as TypePromoteur,
    raisonSociale: '',
    formeJuridique: '',
    numeroRccm: '',
    numeroDfe: '',
    representantLegal: '',
    promoteurNom: '',
    promoteurTelephone: '',
    promoteurCni: '',
  });

  const docs =
    form.typePromoteur === 'MORALE'
      ? [
          { codeType: 'ARRETE_OUVERTURE', libelle: "Arrêté ministériel d'autorisation d'ouverture", description: 'Délivré par le Ministère de la Santé (MSHPCMU).' },
          { codeType: 'RCCM_DFE', libelle: 'Attestation de conformité & RCCM / DFE', description: "Pièces juridiques de l'entreprise et certificat de conformité." },
          { codeType: 'ORDRE_CNI', libelle: "CNI du promoteur & Attestation d'inscription à l'Ordre", description: "Justificatif d'identité et attestation ordinale." },
        ]
      : [
          { codeType: 'ARRETE_OUVERTURE', libelle: "Autorisation d'exercice & ouverture", description: 'Délivrée par le Ministère de la Santé.' },
          { codeType: 'ORDRE_CNI', libelle: "CNI & Inscription à l'Ordre des Médecins", description: "Pièce d'identité et inscription ordinale." },
        ];

  const validateCurrentStep = () => {
    if (step === 1) {
        if (
          !form.responsableNom.trim() ||
          !form.responsablePrenom.trim() ||
          !form.responsableTelephone.trim() ||
          !isValidEmail(form.responsableEmail)
        ) {
          toast.error('Compte incomplet', 'Renseignez le nom, le prénom, le téléphone et une adresse e-mail valide.');
          return false;
        }
    }

    if (step === 2 && (
        !form.cabinetNom.trim() ||
        !form.typeEtablissement.trim() ||
        !form.specialitePrincipale.trim() ||
        !form.adresse.trim() ||
        !form.commune.trim() ||
        !form.ville.trim() ||
        !form.telephonePro.trim() ||
        !isValidEmail(form.emailPro)
    )) {
        toast.error('Informations du cabinet incomplètes', 'Complétez les informations obligatoires du cabinet.');
        return false;
    }

    if (
        step === 3 &&
        (form.typePromoteur === 'MORALE'
          ? !form.raisonSociale.trim() ||
            !form.formeJuridique.trim() ||
            !form.numeroRccm.trim() ||
            !form.numeroDfe.trim() ||
            !form.representantLegal.trim()
          : !form.promoteurNom.trim() || !form.promoteurTelephone.trim() || !form.promoteurCni.trim())
    ) {
        toast.error('Informations juridiques incomplètes', 'Renseignez les informations du promoteur pour continuer.');
        return false;
    }

    if (step === 4 && docs.some((d) => !files[d.codeType])) {
      toast.error('Pièces manquantes', 'Joignez chaque pièce justificative (PDF, PNG, JPEG ou WEBP, 10 Mo maximum) pour continuer.');
      return false;
    }

    return true;
  };

  const goToNextStep = () => {
    if (validateCurrentStep()) setStep((current) => Math.min(current + 1, 5));
  };

  const handleSubmit = async () => {
    if (!certified) {
      toast.error('Attestation requise', 'Veuillez certifier l’exactitude des informations.');
      return;
    }
    if (
      !form.responsableNom.trim() ||
      !form.responsablePrenom.trim() ||
      !form.responsableTelephone.trim() ||
      !form.responsableEmail.trim() ||
      !isValidEmail(form.responsableEmail)
    ) {
      toast.error('Compte incomplet', 'Renseignez le nom, le prénom, le téléphone et une adresse e-mail valide.');
      setStep(1);
      return;
    }
    if (
      !form.cabinetNom.trim() ||
      !form.typeEtablissement.trim() ||
      !form.specialitePrincipale.trim() ||
      !form.adresse.trim() ||
      !form.commune.trim() ||
      !form.ville.trim() ||
      !form.telephonePro.trim() ||
      !form.emailPro.trim() ||
      !isValidEmail(form.emailPro)
    ) {
      toast.error('Informations du cabinet incomplètes', 'Complétez les informations obligatoires du cabinet.');
      setStep(2);
      return;
    }
    if (docs.some((d) => !files[d.codeType])) {
      toast.error('Pièces manquantes', 'Joignez toutes les pièces justificatives avant de soumettre le dossier.');
      setStep(4);
      return;
    }
    setSubmitting(true);
    try {
      const request = {
        responsableNom: form.responsableNom,
        responsablePrenom: form.responsablePrenom,
        responsableEmail: form.responsableEmail,
        responsableTelephone: form.responsableTelephone,
        cabinetNom: form.cabinetNom,
        typeEtablissement: form.typeEtablissement,
        specialitePrincipale: form.specialitePrincipale,
        adresse: form.adresse,
        commune: form.commune,
        ville: form.ville,
        telephonePro: form.telephonePro,
        emailPro: form.emailPro,
        responsableMedicoLegal: form.responsableMedicoLegal || null,
        dateCreationEtablissement: form.dateCreationEtablissement || null,
        typePromoteur: form.typePromoteur,
        raisonSociale: form.raisonSociale || null,
        formeJuridique: form.formeJuridique || null,
        numeroRccm: form.numeroRccm || null,
        numeroDfe: form.numeroDfe || null,
        representantLegal: form.representantLegal || null,
        promoteurNom: form.promoteurNom || null,
        promoteurTelephone: form.promoteurTelephone || null,
        promoteurCni: form.promoteurCni || null,
        documents: [],
      };
      const body = new FormData();
      body.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }));
      for (const doc of docs) {
        body.append(doc.codeType, files[doc.codeType]);
      }
      const res = await apiFetch<CabinetDossierDetail>('/api/public/onboarding/register', {
        method: 'POST',
        body,
      });
      saveTrackingToken(res.numeroDossier, res.jetonSuivi);
      setCreatedDossier(res);
      setStep(6);
      toast.success('Demande enregistrée', `Numéro de dossier : ${res.numeroDossier}`);
    } catch (err) {
      toast.error('Soumission impossible', err instanceof ApiClientError ? err.message : 'Erreur lors de la création.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f7f8f4] text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface [&_*]:!rounded-none [&_[data-step-indicator]]:!rounded-full">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <DotField
          className="h-full w-full"
          pattern="grid"
          dotRadius={1.5}
          dotSpacing={14}
          gradientFrom={resolvedTheme === 'dark' ? '#494D54' : '#1B787B'}
          gradientTo={resolvedTheme === 'dark' ? '#8B9098' : '#2F8A8D'}
          gradientAngle={135}
          cursorRadius={240}
          bulgeStrength={0.6}
          glowColor={resolvedTheme === 'dark' ? '#F4E6C6' : '#FFF8E8'}
          glowRadius={160}
          glowIntensity={0.65}
          baseOpacity={resolvedTheme === 'dark' ? 0.28 : 0.42}
          waveAmplitude={0}
          speed={1}
          sparkle={false}
          interactive
          holdToZoom
          intro
          lightMode={resolvedTheme === 'light'}
        />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <div className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-8">
          <Link
            to="/cabinets"
            className="inline-flex items-center gap-2 bg-light-surface px-4 py-2.5 font-label text-label-md text-light-on-surface shadow-sm ring-1 ring-black/5 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:bg-dark-surface-container-high dark:text-dark-on-surface"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Retour
          </Link>
        </div>

        <section className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-8 sm:py-8">
          <div
            data-testid="cabinet-registration-panel"
            className="w-full border border-light-outline-variant bg-light-surface shadow-[0_24px_70px_-35px_rgba(0,0,0,0.16)] dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
          >
            <div className="border-b border-light-outline-variant/70 px-6 py-6 sm:px-9 sm:py-7 dark:border-dark-outline-variant">
              <p className="mb-2 font-label text-label-sm font-semibold uppercase tracking-[0.18em] text-light-primary dark:text-dark-primary">
                Espace cabinet · Inscription
              </p>
              <h1 className="font-headline text-headline-lg sm:text-display-sm">Créez votre dossier cabinet</h1>
              <p className="mt-2 max-w-2xl font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Quelques étapes pour présenter votre établissement et préparer son instruction par MonCabinet.
              </p>
            </div>

            <nav
              aria-label="Étapes d'inscription"
              className="border-b border-light-outline-variant px-5 py-5 sm:px-8 dark:border-dark-outline-variant"
            >
              <ol className="flex min-w-0 overflow-x-auto pb-2">
                {STEPS.map((s, index) => {
                  const isCurrent = step === s.id;
                  const isComplete = step > s.id;

                  return (
                    <li key={s.id} className="flex min-w-[165px] flex-1 items-center">
                      <button
                        type="button"
                        aria-label={`${s.num} ${s.label}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        disabled={step === 6 || s.id > step}
                        onClick={() => step > s.id && setStep(s.id)}
                        className={`flex min-w-0 items-center gap-3 py-2 text-left transition-colors ${
                          isCurrent
                            ? 'text-[#1B787B] dark:text-dark-primary'
                            : isComplete
                              ? 'text-[#1B787B] dark:text-dark-primary'
                              : 'text-light-on-surface-variant/75 dark:text-dark-on-surface-variant/75'
                        } disabled:cursor-not-allowed`}
                      >
                        <span
                          data-step-indicator=""
                          className={`!rounded-full flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-mono-sm transition-colors ${
                            isCurrent
                              ? 'border-[#1B787B] bg-[#1B787B] text-white'
                              : isComplete
                                ? 'border-[#2F8A8D] bg-[#E7F1F1] text-[#1B787B] dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                                : 'border-light-outline-variant bg-light-surface dark:border-dark-outline-variant dark:bg-dark-surface-container-high'
                          }`}
                        >
                          {isComplete ? <Check className="h-4 w-4" aria-hidden="true" /> : s.num}
                        </span>
                        <span className="flex min-w-0 flex-col items-start gap-1">
                          <span className="truncate font-label text-label-sm font-medium sm:text-label-md">{s.label}</span>
                        </span>
                      </button>
                      {index < STEPS.length - 1 && (
                        <span
                          aria-hidden="true"
                          data-step-separator=""
                          className={`mx-3 h-px min-w-3 flex-1 ${
                            isComplete
                              ? 'bg-[#2F8A8D] dark:bg-dark-primary'
                              : 'bg-light-outline-variant dark:bg-dark-outline-variant'
                          }`}
                        />
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div
              role="region"
              aria-label="Formulaire d'inscription cabinet"
              className="min-w-0 p-5 sm:p-8 lg:p-10"
              aria-live="polite"
            >

      {/* Step 1 */}
      {step === 1 && (
        <section className={stepSectionClass}>
          <div>
            <h1 className="font-headline text-headline-md">1. Informations du responsable</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ces informations serviront à vous identifier et à vous contacter pendant l&apos;instruction du dossier.
              Vous créerez votre mot de passe uniquement après approbation.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Nom du responsable</span>
              <input
                type="text"
                required
                value={form.responsableNom}
                onChange={(e) => setForm({ ...form, responsableNom: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Prénom</span>
              <input
                type="text"
                required
                value={form.responsablePrenom}
                onChange={(e) => setForm({ ...form, responsablePrenom: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Adresse email *</span>
              <input
                type="email"
                required
                placeholder="dr.diallo@moncabinet-clinique.ci"
                value={form.responsableEmail}
                onChange={(e) => setForm({ ...form, responsableEmail: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Téléphone</span>
              <input
                type="tel"
                required
                value={form.responsableTelephone}
                onChange={(e) => setForm({ ...form, responsableTelephone: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={goToNextStep}
              className="raised-link-button raised-registration-button"
            >
              <span className="raised-link-button__shadow" aria-hidden="true" />
              <span className="raised-link-button__edge" aria-hidden="true" />
              <span className="raised-link-button__front inline-flex items-center gap-2 rounded-xl bg-light-secondary px-5 py-3 font-label text-label-lg text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary">
                Continuer
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <section className={stepSectionClass}>
          <div>
            <h2 className="font-headline text-headline-md">2. Informations du cabinet</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Renseignez l&apos;établissement tel qu&apos;il apparaît sur vos documents officiels.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Dénomination officielle</span>
              <input
                type="text"
                required
                value={form.cabinetNom}
                onChange={(e) => setForm({ ...form, cabinetNom: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Type d&apos;établissement</span>
              <select
                required
                value={form.typeEtablissement}
                onChange={(e) => setForm({ ...form, typeEtablissement: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <option value="">Choisir un type d’établissement</option>
                <option>Clinique de proximité</option>
                <option>Cabinet médical</option>
                <option>Centre de santé urbain</option>
                <option>Polyclinique</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Spécialité principale</span>
              <select
                required
                value={form.specialitePrincipale}
                onChange={(e) => setForm({ ...form, specialitePrincipale: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <option value="">Choisir une spécialité</option>
                <option>Médecine générale &amp; Pédiatrie</option>
                <option>Gynécologie-Obstétrique</option>
                <option>Cardiologie</option>
                <option>Cabinet dentaire</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Adresse</span>
              <input
                type="text"
                required
                value={form.adresse}
                onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Commune</span>
              <input
                type="text"
                required
                value={form.commune}
                onChange={(e) => setForm({ ...form, commune: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Ville</span>
              <input
                type="text"
                required
                value={form.ville}
                onChange={(e) => setForm({ ...form, ville: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Téléphone professionnel</span>
              <input
                type="tel"
                required
                value={form.telephonePro}
                onChange={(e) => setForm({ ...form, telephonePro: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Email professionnel</span>
              <input
                type="email"
                required
                value={form.emailPro}
                onChange={(e) => setForm({ ...form, emailPro: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Responsable médico-légal</span>
              <input
                type="text"
                value={form.responsableMedicoLegal}
                onChange={(e) => setForm({ ...form, responsableMedicoLegal: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
          </div>
          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(1)} className="px-4 py-2.5 rounded-lg border border-light-outline-variant font-label text-label-lg">
              Retour
            </button>
            <button type="button"             onClick={goToNextStep} className="px-5 py-2.5 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg">
              Continuer
            </button>
          </div>
        </section>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <section className={stepSectionClass}>
          <div>
            <h2 className="font-headline text-headline-md">3. Informations juridiques du promoteur</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Les champs s&apos;adaptent automatiquement au statut juridique sélectionné.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setForm({ ...form, typePromoteur: 'MORALE' })}
              className={`p-4 rounded-xl text-left border-2 transition-colors ${
                form.typePromoteur === 'MORALE'
                  ? 'border-light-primary bg-light-primary-container text-light-on-primary-container dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <span className="font-title text-title-md block">Promoteur personne morale</span>
              <span className="font-body text-body-sm">Société (SARL, SA, SAS) ou association</span>
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, typePromoteur: 'PHYSIQUE' })}
              className={`p-4 rounded-xl text-left border-2 transition-colors ${
                form.typePromoteur === 'PHYSIQUE'
                  ? 'border-light-primary bg-light-primary-container text-light-on-primary-container dark:border-dark-primary dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <span className="font-title text-title-md block">Promoteur personne physique</span>
              <span className="font-body text-body-sm">Praticien exerçant en nom propre</span>
            </button>
          </div>

          {form.typePromoteur === 'MORALE' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-label-md">Raison sociale</span>
                <input
                  type="text"
                  required
                  value={form.raisonSociale}
                  onChange={(e) => setForm({ ...form, raisonSociale: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Forme juridique</span>
                <select
                  required
                  value={form.formeJuridique}
                  onChange={(e) => setForm({ ...form, formeJuridique: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <option value="">Choisir une forme juridique</option>
                  <option>SARL</option>
                  <option>SA</option>
                  <option>SAS</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Numéro RCCM</span>
                <input
                  type="text"
                  required
                  value={form.numeroRccm}
                  onChange={(e) => setForm({ ...form, numeroRccm: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Numéro DFE / Compte Contribuable</span>
                <input
                  type="text"
                  required
                  value={form.numeroDfe}
                  onChange={(e) => setForm({ ...form, numeroDfe: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Représentant légal</span>
                <input
                  type="text"
                  required
                  value={form.representantLegal}
                  onChange={(e) => setForm({ ...form, representantLegal: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-label-md">Nom et prénoms du promoteur</span>
                <input
                  type="text"
                  required
                  value={form.promoteurNom}
                  onChange={(e) => setForm({ ...form, promoteurNom: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Téléphone</span>
                <input
                  type="text"
                  required
                  value={form.promoteurTelephone}
                  onChange={(e) => setForm({ ...form, promoteurTelephone: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">N° CNI / Passeport</span>
                <input
                  type="text"
                  required
                  value={form.promoteurCni}
                  onChange={(e) => setForm({ ...form, promoteurCni: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
            </div>
          )}

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(2)} className="px-4 py-2.5 rounded-lg border border-light-outline-variant font-label text-label-lg">
              Retour
            </button>
            <button type="button"             onClick={goToNextStep} className="px-5 py-2.5 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg">
              Continuer
            </button>
          </div>
        </section>
      )}

      {/* Step 4 */}
      {step === 4 && (
        <section className={stepSectionClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md">4. Pièces justificatives requises</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Pièces à fournir pour l&apos;instruction de votre demande.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
              Liste adaptée : {form.typePromoteur === 'MORALE' ? 'Personne morale' : 'Personne physique'}
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {docs.map((doc) => (
              <article
                key={doc.codeType}
                className="p-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-high flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-md">{doc.libelle}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {doc.description}
                    </p>
                  </div>
                  {files[doc.codeType] ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-md">
                      Jointe
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-md">
                      À joindre
                    </span>
                  )}
                </div>
                <label className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 cursor-pointer dark:border-dark-outline-variant dark:bg-dark-surface-container-high">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {files[doc.codeType]
                      ? `${files[doc.codeType].name} · ${(files[doc.codeType].size / 1024 / 1024).toFixed(2)} Mo`
                      : 'Choisir un fichier (PDF, PNG, JPEG ou WEBP · 10 Mo max)'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                    aria-label={`Fichier pour ${doc.libelle}`}
                    className="font-label text-label-sm file:mr-3 file:rounded-md file:border-0 file:bg-light-primary file:px-3 file:py-1.5 file:text-white"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setFiles((prev) => ({ ...prev, [doc.codeType]: file }));
                    }}
                  />
                </label>
              </article>
            ))}
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface dark:bg-dark-surface-container-high p-3 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Les pièces sont transmises de façon sécurisée lors de l&apos;enregistrement. Un jeton privé de suivi vous sera remis à l&apos;issue pour déposer ou remplacer une pièce ; conservez-le précieusement.
          </div>

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(3)} className="px-4 py-2.5 rounded-lg border border-light-outline-variant font-label text-label-lg">
              Retour
            </button>
            <button type="button"             onClick={() => setStep(5)} className="px-5 py-2.5 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg">
              Continuer
            </button>
          </div>
        </section>
      )}

      {/* Step 5 */}
      {step === 5 && (
        <section className={stepSectionClass}>
          <div>
            <h2 className="font-headline text-headline-md">5. Récapitulatif avant soumission</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Vérifiez l&apos;exactitude de vos informations avant de transmettre votre dossier.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-label text-label-md text-light-primary">Cabinet</span>
              <p className="font-title text-title-md mt-1">{form.cabinetNom}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {form.typeEtablissement} • {form.commune}, {form.ville}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-label text-label-md text-light-primary">Promoteur &amp; Juridique</span>
              <p className="font-title text-title-md mt-1">
                {form.typePromoteur === 'MORALE' ? form.raisonSociale : form.promoteurNom}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {form.typePromoteur === 'MORALE' ? `RCCM ${form.numeroRccm}` : `CNI ${form.promoteurCni}`} •{' '}
                {form.responsableEmail || 'Email à renseigner'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5">
            <span className="font-label text-label-md">Pièces justificatives ({docs.length} fichiers joints)</span>
            {docs.map((d) => (
              <p key={d.codeType} className="font-body text-body-sm text-light-on-surface-variant">
                • {d.libelle} — {files[d.codeType]?.name || 'manquante'}
              </p>
            ))}
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={certified}
              onChange={(e) => setCertified(e.target.checked)}
              className="rounded border-light-outline text-light-primary"
            />
            <span className="font-body text-body-sm">
              Je certifie sur l&apos;honneur l&apos;exactitude des informations et m&apos;engage à fournir des pièces authentiques.
            </span>
          </label>

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(4)} className="px-4 py-2.5 rounded-lg border border-light-outline-variant font-label text-label-lg">
              Retour
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="px-5 py-2.5 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-60"
            >
              {submitting ? 'Enregistrement...' : 'Enregistrer la demande'}
            </button>
          </div>
        </section>
      )}

      {/* Step 6 */}
      {step === 6 && createdDossier && (
        <section className="flex flex-col items-center gap-5 py-6 text-center">
          <div className="w-14 h-14 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="flex flex-col gap-2 max-w-md">
            <h2 className="font-headline text-headline-lg">Votre demande a bien été enregistrée.</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Votre dossier est en attente d’instruction. L’accès au cabinet sera activé après vérification et approbation par MonCabinet.
            </p>
          </div>

          <div className="grid w-full max-w-md grid-cols-2 gap-3 border-y border-light-outline-variant py-4 text-left dark:border-dark-outline-variant">
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant">Numéro de dossier</span>
              <p className="font-mono text-mono-md font-semibold">{createdDossier.numeroDossier}</p>
            </div>
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant">Établissement</span>
              <p className="font-body text-body-md">{createdDossier.cabinetNom}</p>
            </div>
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant">Statut</span>
              <p className="font-label text-label-md text-warning">
                {createdDossier.statut === 'DOCUMENTS_MANQUANTS' ? 'Documents manquants' : 'En attente de vérification'}
              </p>
            </div>
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant">Prochaine étape</span>
              <p className="font-body text-body-sm text-light-on-surface-variant">Instruction par MonCabinet</p>
            </div>
          </div>

          <Link
            to={`/suivi-dossier/${createdDossier.numeroDossier}`}
            className="px-6 py-3 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90"
          >
            Consulter mon dossier
          </Link>
        </section>
      )}
              </div>
            </div>
        </section>
      </div>
    </main>
  );
};
