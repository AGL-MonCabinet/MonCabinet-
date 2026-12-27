import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, BadgeCheck, Building2, Camera, Check, CheckCircle2, Copy, FileUp, Info, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { apiFetch, ApiClientError } from '../../lib/api';
import { Badge } from '../../components/ui/Badge';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { CabinetDossierDetail, PublicPlatformSettings, TypePromoteur } from '../../types/api';
import { useAvatarStore } from '../../stores/avatarStore';
import { toast } from '../../stores/toastStore';
import { CabinetMapPicker } from '../../components/public/CabinetMapPicker';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_UPLOAD_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];

const ESTABLISHMENT_TYPES = [
  'Cabinet médical',
  'Clinique de proximité',
  'Centre de santé urbain',
  'Polyclinique',
  'Cabinet dentaire',
  'Laboratoire d’analyses',
  'Centre d’imagerie médicale',
  'Autre',
];

const SPECIALTIES = [
  'Médecine générale & Pédiatrie',
  'Médecine générale',
  'Gynécologie-Obstétrique',
  'Cardiologie',
  'Pédiatrie',
  'Dermatologie',
  'Ophtalmologie',
  'ORL',
  'Cabinet dentaire',
  'Autre',
];

const LEGAL_FORMS = [
  'SARL',
  'SA',
  'SAS',
  'Cabinet de groupe',
  'Association',
  'ONG',
  'Autre',
];

const formatBytesLabel = (bytes: number) => {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const CABINET_STEPS = [
  { id: 1, num: '01', label: 'Responsable' },
  { id: 2, num: '02', label: 'Cabinet' },
  { id: 3, num: '03', label: 'Juridique' },
  { id: 4, num: '04', label: 'Documents' },
  { id: 5, num: '05', label: 'Récapitulatif' },
  { id: 6, num: '06', label: 'Confirmation' },
];

const SOLO_STEPS = [
  { id: 1, num: '01', label: 'Identité' },
  { id: 2, num: '02', label: 'Local & Carte' },
  { id: 4, num: '03', label: 'Documents' },
  { id: 5, num: '04', label: 'Récapitulatif' },
  { id: 6, num: '05', label: 'Confirmation' },
];
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const stepSectionClass =
  'flex flex-col gap-5';

export const CabinetRegistrationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const setStoredPhoto = useAvatarStore((s) => s.setPhoto);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const modeParam = searchParams.get('mode');
  const initialMode: 'CABINET' | 'SOLO' | null =
    modeParam === 'solo' ? 'SOLO' : modeParam === 'cabinet' ? 'CABINET' : null;
  const [registrationMode, setRegistrationMode] = useState<'CABINET' | 'SOLO' | null>(initialMode);
  const isSolo = registrationMode === 'SOLO';
  const activeSteps = isSolo ? SOLO_STEPS : CABINET_STEPS;

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const selectedPlanParam = searchParams.get('plan');
  const selectedPlanLabel = isSolo
    ? '15 000 FCFA / mois après essai'
    : selectedPlanParam === 'annuel'
      ? 'Offre annuelle · 350 000 FCFA / an'
      : selectedPlanParam === 'mensuel'
        ? 'Offre mensuelle · 30 000 FCFA / mois'
        : null;
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdDossier, setCreatedDossier] = useState<CabinetDossierDetail | null>(null);
  const [certified, setCertified] = useState(false);
  const [cguAccepted, setCguAccepted] = useState(false);
  const [sameAsResponsable, setSameAsResponsable] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File | null>>({});
  const [copiedCode, setCopiedCode] = useState(false);
  const [otherTypeEtablissement, setOtherTypeEtablissement] = useState('');
  const [otherSpecialite, setOtherSpecialite] = useState('');
  const [platformSettings, setPlatformSettings] = useState<PublicPlatformSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState(false);

  const loadPlatformSettings = async () => {
    setSettingsLoading(true);
    setSettingsError(false);
    try {
      setPlatformSettings(await apiFetch<PublicPlatformSettings>('/api/public/platform-settings'));
    } catch {
      setSettingsError(true);
    } finally {
      setSettingsLoading(false);
    }
  };

  useEffect(() => {
    void loadPlatformSettings();
  }, []);

  const [form, setForm] = useState({
    responsableNom: '',
    responsablePrenom: '',
    responsableEmail: '',
    responsableTelephone: '',
    cabinetNom: '',
    typeEtablissement: initialMode === 'SOLO' ? 'Cabinet médical' : '',
    specialitePrincipale: '',
    adresse: '',
    commune: '',
    ville: '',
    latitude: '',
    longitude: '',
    telephonePro: '',
    emailPro: '',
    responsableMedicoLegal: '',
    dateCreationEtablissement: '',
    horaires: 'Lun - Sam • 07:30 - 19:00',
    typePromoteur: (initialMode === 'SOLO' ? 'PHYSIQUE' : 'MORALE') as TypePromoteur,
    raisonSociale: '',
    formeJuridique: '',
    numeroRccm: '',
    numeroDfe: '',
    representantLegal: '',
    promoteurNom: '',
    promoteurTelephone: '',
    promoteurCni: '',
    numeroOrdre: '',
  });

  const handleSwitchMode = (mode: 'CABINET' | 'SOLO') => {
    if (mode === registrationMode) return;
    setRegistrationMode(mode);
    setStep(1);
    setSelectedFiles({});
    setForm((prev) => ({
      ...prev,
      typePromoteur: mode === 'SOLO' ? 'PHYSIQUE' : 'MORALE',
      typeEtablissement: mode === 'SOLO' ? 'Cabinet médical' : prev.typeEtablissement,
    }));
  };

  const handlePhotoSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Format non accepté', 'Veuillez importer une image JPG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('Image trop volumineuse', 'La taille maximale est de 2 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const docs =
    !isSolo && form.typePromoteur === 'MORALE'
      ? [
          { codeType: 'ARRETE_OUVERTURE', libelle: "Arrêté ministériel d'autorisation d'ouverture", description: 'Délivré par le Ministère de la Santé (MSHPCMU).' },
          { codeType: 'RCCM_DFE', libelle: 'Attestation de conformité & RCCM / DFE', description: "Pièces juridiques de l'entreprise et certificat de conformité." },
          { codeType: 'ORDRE_CNI', libelle: "CNI du promoteur & Attestation d'inscription à l'Ordre", description: "Justificatif d'identité et attestation ordinale." },
        ]
      : [
          { codeType: 'AUTORISATION_EXERCICE', libelle: "Autorisation officielle d'exercice", description: "Document officiel indiquant que le praticien a le droit d'exercer." },
          { codeType: 'ORDRE_CNI', libelle: "CNI / Passeport & Inscription à l'Ordre", description: "Pièce d'identité et justificatif d'inscription ordinale." },
          { codeType: 'JUSTIFICATIF_LOCAL', libelle: 'Justificatif du local / Diplôme (optionnel)', description: 'Bail, attestation de domiciliation ou diplôme complémentaire.' },
        ];

  const resolvedTypeEtablissement =
    form.typeEtablissement === 'Autre' ? otherTypeEtablissement.trim() : form.typeEtablissement.trim();
  const resolvedSpecialite =
    form.specialitePrincipale === 'Autre' ? otherSpecialite.trim() : form.specialitePrincipale.trim();

  const validateFileSelection = (file: File | null): boolean => {
    if (!file) return false;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext)) {
      toast.error('Format non accepté', 'Veuillez sélectionner un fichier PDF, JPG ou PNG.');
      return false;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error('Fichier trop volumineux', 'La taille maximale autorisée est de 10 Mo.');
      return false;
    }
    return true;
  };

  const handleFileChange = (codeType: string, file: File | null) => {
    if (!file) {
      setSelectedFiles((prev) => ({ ...prev, [codeType]: null }));
      return;
    }
    if (!validateFileSelection(file)) return;
    setSelectedFiles((prev) => ({ ...prev, [codeType]: file }));
  };

  const validateStep3 = () =>
    form.typePromoteur === 'MORALE'
      ? Boolean(
          form.raisonSociale.trim() &&
            form.formeJuridique.trim() &&
            form.numeroRccm.trim() &&
            form.numeroDfe.trim() &&
            form.representantLegal.trim()
        )
      : Boolean(form.promoteurNom.trim() && form.promoteurTelephone.trim() && form.promoteurCni.trim());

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
        !resolvedTypeEtablissement ||
        !resolvedSpecialite ||
        !form.adresse.trim() ||
        !form.commune.trim() ||
        !form.ville.trim() ||
        !form.telephonePro.trim() ||
        !isValidEmail(form.emailPro)
    )) {
        toast.error('Informations du cabinet incomplètes', 'Complétez les informations obligatoires du cabinet.');
        return false;
    }

    if (step === 3 && !validateStep3()) {
        toast.error('Informations juridiques incomplètes', 'Renseignez les informations du promoteur pour continuer.');
        return false;
    }

    return true;
  };

  const goToNextStep = () => {
    if (!validateCurrentStep()) return;
    setStep((current) => {
      if (isSolo && current === 2) return 4;
      return Math.min(current + 1, 5);
    });
  };

  const handleCopyDossierCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      toast.success('Numéro copié', `${code} copié dans le presse-papiers.`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error('Copie impossible', 'Sélectionnez le numéro manuellement pour le copier.');
    }
  };

  const handleSubmit = async () => {
    if (!platformSettings?.cabinetRegistrationEnabled) return;
    if (!certified || !cguAccepted) {
      toast.error(
        'Validation requise',
        'Veuillez certifier l’exactitude des informations et accepter les CGU et la politique de confidentialité.'
      );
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
      !resolvedTypeEtablissement ||
      !resolvedSpecialite ||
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
    if (!isSolo && !validateStep3()) {
      toast.error('Informations juridiques incomplètes', 'Renseignez les informations du promoteur pour continuer.');
      setStep(3);
      return;
    }
    setSubmitting(true);
    try {
      let res = await apiFetch<CabinetDossierDetail>('/api/public/onboarding/register', {
        method: 'POST',
        body: JSON.stringify({
          responsableNom: form.responsableNom,
          responsablePrenom: form.responsablePrenom,
          responsableEmail: form.responsableEmail,
          responsableTelephone: form.responsableTelephone,
          cabinetNom: form.cabinetNom,
          typeEtablissement: resolvedTypeEtablissement,
          specialitePrincipale: resolvedSpecialite,
          adresse: form.adresse,
          commune: form.commune,
          ville: form.ville,
          latitude: form.latitude.trim() ? Number(form.latitude) : null,
          longitude: form.longitude.trim() ? Number(form.longitude) : null,
          telephonePro: form.telephonePro,
          emailPro: form.emailPro,
          horaires: form.horaires.trim() || null,
          responsableMedicoLegal: form.responsableMedicoLegal || null,
          dateCreationEtablissement: form.dateCreationEtablissement || null,
          typePromoteur: isSolo ? 'PHYSIQUE' : form.typePromoteur,
          raisonSociale: isSolo ? null : form.raisonSociale || null,
          formeJuridique: isSolo ? null : form.formeJuridique || null,
          numeroRccm: isSolo ? null : form.numeroRccm || null,
          numeroDfe: isSolo ? null : form.numeroDfe || null,
          representantLegal: isSolo ? null : form.representantLegal || null,
          promoteurNom: isSolo ? `${form.responsablePrenom.trim()} ${form.responsableNom.trim()}` : form.promoteurNom || null,
          promoteurTelephone: isSolo ? form.responsableTelephone : form.promoteurTelephone || null,
          promoteurCni: isSolo ? null : form.promoteurCni || null,
          numeroOrdre: form.numeroOrdre.trim() || null,
          cguAcceptees: cguAccepted,
        }),
      });

      let failedUploads = 0;
      for (const doc of res.documents) {
        const file = selectedFiles[doc.codeType];
        if (!file) continue;
        try {
          const fd = new FormData();
          fd.append('file', file);
          res = await apiFetch<CabinetDossierDetail>(
            `/api/public/onboarding/suivi/${encodeURIComponent(res.numeroDossier)}/documents/${doc.id}`,
            { method: 'POST', body: fd }
          );
        } catch {
          failedUploads += 1;
        }
      }

      if (photoPreview && res.cabinetSlug) {
        setStoredPhoto(res.cabinetSlug, photoPreview);
        if (res.cabinetId) setStoredPhoto(res.cabinetId, photoPreview);
      }
      setCreatedDossier(res);
      setStep(6);
      if (failedUploads > 0) {
        toast.error(
          'Certaines pièces n’ont pas pu être transmises',
          `${failedUploads} fichier(s) pourront être déposés depuis la page de suivi.`
        );
      } else {
        toast.success('Demande enregistrée', `Numéro de dossier : ${res.numeroDossier}`);
      }
    } catch (err) {
      toast.error('Soumission impossible', err instanceof ApiClientError ? err.message : 'Erreur lors de la création.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-muted/40 text-foreground dark:bg-background">
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-4">
              <BrandLogo to="/" />
              <span className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
              <Link
                to="/cabinets"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Retour
              </Link>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <section className="mx-auto flex w-full max-w-6xl flex-1 items-start px-4 py-8 sm:px-6 sm:py-10">
          <div
            data-testid="cabinet-registration-panel"
            className="w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm"
          >
            <div className="flex flex-col gap-5 border-b border-border px-6 py-6 sm:px-9 sm:py-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      <ShieldCheck data-icon="inline-start" />
                      {registrationMode === null
                        ? 'Inscription · MonCabinet'
                        : isSolo
                          ? 'Praticien indépendant · Inscription'
                          : 'Espace cabinet · Inscription'}
                    </Badge>
                    <Badge variant="success">
                      <BadgeCheck data-icon="inline-start" />
                      30 jours d&apos;essai gratuit
                    </Badge>
                    {registrationMode !== null && selectedPlanLabel && (
                      <Badge variant="secondary">
                        {selectedPlanLabel}
                      </Badge>
                    )}
                  </div>
                  <h1 className="font-headline text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {registrationMode === null
                      ? 'Quel espace souhaitez-vous créer ?'
                      : isSolo
                        ? 'Créez votre compte praticien'
                        : 'Créez votre dossier cabinet'}
                  </h1>
                  <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                    {registrationMode === null
                      ? 'Choisissez la formule adaptée à votre activité pour accéder au formulaire correspondant.'
                      : isSolo
                        ? 'Un espace unique pour gérer vos rendez-vous, vos patients et votre caisse (local fixe requis).'
                        : 'Quelques étapes simples pour présenter votre établissement et préparer son instruction par MonCabinet.'}
                  </p>
                </div>
                {registrationMode !== null ? (
                  <div className="flex shrink-0 items-center gap-2 self-start">
                    {step !== 6 && (
                      <button
                        type="button"
                        onClick={() => {
                          setRegistrationMode(null);
                          setStep(1);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Changer de type
                      </button>
                    )}
                    <Badge variant="secondary" className="font-mono">
                      Étape {Math.max(1, activeSteps.findIndex((s) => s.id === step) + 1)} / {activeSteps.length}
                    </Badge>
                  </div>
                ) : null}
              </div>
            </div>

            {registrationMode === null ? (
              <div className="grid grid-cols-1 gap-6 p-6 sm:p-10 md:grid-cols-2">
                {[
                  {
                    id: 'CABINET' as const,
                    title: 'Cabinet / Clinique',
                    icon: Building2,
                    iconWrap:
                      'bg-[#1B787B]/10 text-[#1B787B] group-hover:bg-[#1B787B] group-hover:text-white dark:bg-[#76dcb4]/12 dark:text-[#76dcb4] dark:group-hover:bg-[#76dcb4] dark:group-hover:text-[#07110d]',
                    hoverBorder: 'hover:border-[#1B787B] dark:hover:border-[#76dcb4]',
                  },
                  {
                    id: 'SOLO' as const,
                    title: 'Praticien indépendant',
                    icon: UserRound,
                    iconWrap:
                      'bg-[#5B3FD9]/10 text-[#5B3FD9] group-hover:bg-[#5B3FD9] group-hover:text-white dark:bg-[#8E7AF5]/15 dark:text-[#8E7AF5] dark:group-hover:bg-[#8E7AF5] dark:group-hover:text-[#0d0a1f]',
                    hoverBorder: 'hover:border-[#5B3FD9] dark:hover:border-[#8E7AF5]',
                  },
                ].map((opt, idx) => {
                  const Icon = opt.icon;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSwitchMode(opt.id)}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      className={`group flex min-h-[260px] flex-col items-center justify-center gap-6 rounded-2xl border border-border bg-background p-10 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[300px] ${opt.hoverBorder}`}
                    >
                      <span
                        className={`flex h-24 w-24 items-center justify-center rounded-3xl transition-colors duration-200 sm:h-28 sm:w-28 ${opt.iconWrap}`}
                      >
                        <Icon className="h-12 w-12 sm:h-14 sm:w-14" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className="font-headline text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                        {opt.title}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            ) : (
            <>

            {settingsLoading ? (
              <p role="status" className="px-6 py-8 text-sm text-light-on-surface-variant">Chargement des paramètres d’inscription…</p>
            ) : settingsError ? (
              <div className="p-6 sm:p-9">
                <p role="alert" className="text-sm text-error">Impossible de vérifier si les inscriptions sont ouvertes.</p>
                <button type="button" onClick={() => void loadPlatformSettings()} className="mt-3 text-sm font-semibold text-light-primary hover:underline">
                  Réessayer
                </button>
              </div>
            ) : !platformSettings?.cabinetRegistrationEnabled ? (
              <div className="space-y-3 p-6 sm:p-9">
                <h2 className="font-headline text-xl font-semibold">Les inscriptions sont temporairement suspendues</h2>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Contactez l’assistance pour toute question ou demande d’information.
                </p>
                <a className="font-label text-label-md font-semibold text-light-primary hover:underline dark:text-dark-primary" href={`mailto:${platformSettings?.supportEmail ?? ''}`}>
                  {platformSettings?.supportEmail}
                </a>
              </div>
            ) : (
              <>
            <nav
              aria-label="Étapes d'inscription"
              className="border-b border-border bg-muted/20 px-6 py-4 sm:px-9"
            >
              <ol className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 lg:flex lg:items-center lg:gap-0">
                {activeSteps.map((s, index) => {
                  const isCurrent = step === s.id;
                  const isComplete = step > s.id;

                  return (
                    <li key={s.id} className="flex min-w-0 items-center lg:flex-1">
                      <button
                        type="button"
                        aria-label={`${s.num} ${s.label}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        disabled={step === 6 || s.id > step}
                        onClick={() => step > s.id && setStep(s.id)}
                        className={`flex min-w-0 items-center gap-2.5 py-1 text-left transition-colors ${
                          isCurrent
                            ? 'text-primary'
                            : isComplete
                              ? 'text-primary'
                              : 'text-muted-foreground'
                        } disabled:cursor-not-allowed`}
                      >
                        <span
                          data-step-indicator=""
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold transition-colors ${
                            isCurrent
                              ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                              : isComplete
                                ? 'border-primary/40 bg-primary/10 text-primary'
                                : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          {isComplete ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
                        </span>
                        <span className={`truncate text-xs font-medium sm:text-[13px] ${isCurrent ? 'text-foreground font-semibold' : ''}`}>
                          {s.label}
                        </span>
                      </button>
                      {index < activeSteps.length - 1 && (
                        <span
                          aria-hidden="true"
                          data-step-separator=""
                          className={`mx-2.5 hidden h-px min-w-3 flex-1 lg:block ${
                            isComplete ? 'bg-primary/60' : 'bg-border'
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
            <h2 className="font-headline text-headline-md">
              {isSolo ? '1. Votre identité & photo' : '1. Informations du responsable'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ces informations serviront à vous identifier et à vous contacter pendant l&apos;instruction du dossier.
              Vous créerez votre mot de passe uniquement après approbation.
            </p>
          </div>
          {isSolo && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border">
                {photoPreview ? (
                  <img src={photoPreview} alt="Aperçu profil" className="h-full w-full object-cover" />
                ) : (
                  <UserRound className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm font-semibold text-foreground">Photo de profil (optionnelle)</p>
                <p className="text-xs text-muted-foreground">Affichée sur votre fiche praticien. JPG, PNG ou WebP (max 2 Mo).</p>
                <p className="flex items-start gap-1.5 text-[11px] text-[#1B787B] dark:text-[#76dcb4]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Une photo rend votre profil plus cohérent et rassurant vis-à-vis des patients.</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoSelect} className="sr-only" />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    {photoPreview ? 'Changer la photo' : 'Importer une photo'}
                  </button>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-error hover:bg-muted"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Nom du responsable *</span>
              <input
                type="text"
                required
                value={form.responsableNom}
                onChange={(e) => setForm({ ...form, responsableNom: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Prénom *</span>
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
              <span className="font-label text-label-md">Téléphone *</span>
              <input
                type="tel"
                required
                placeholder="+225 07 01 02 03 04"
                value={form.responsableTelephone}
                onChange={(e) => setForm({ ...form, responsableTelephone: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
          </div>
          <div className="flex justify-end border-t border-border pt-5">
            <button
              type="button"
              onClick={goToNextStep}
              className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Continuer
            </button>
          </div>
        </section>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <section className={stepSectionClass}>
          <div>
            <h2 className="font-headline text-headline-md">
              {isSolo ? '2. Votre local & localisation' : '2. Informations du cabinet'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isSolo
                ? 'Un local fixe est requis pour valider votre inscription et apparaître sur la carte MonCabinet.'
                : "Renseignez l'établissement tel qu'il apparaît sur vos documents officiels."}
            </p>
          </div>
          {!isSolo && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-muted-foreground ring-1 ring-border">
                {photoPreview ? (
                  <img src={photoPreview} alt="Aperçu établissement" className="h-full w-full object-cover" />
                ) : (
                  <Building2 className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-sm font-semibold text-foreground">Photo ou logo de l&apos;établissement (optionnel)</p>
                <p className="text-xs text-muted-foreground">Affichée sur votre carte de recherche patient. JPG, PNG ou WebP (max 2 Mo).</p>
                <p className="flex items-start gap-1.5 text-[11px] text-[#1B787B] dark:text-[#76dcb4]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Une photo rend votre fiche plus cohérente et rassurante vis-à-vis des patients.</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoSelect} className="sr-only" />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:border-primary hover:text-primary"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    {photoPreview ? 'Changer la photo' : 'Importer une photo'}
                  </button>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-error hover:bg-muted"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Dénomination officielle *</span>
              <input
                type="text"
                required
                value={form.cabinetNom}
                onChange={(e) => setForm({ ...form, cabinetNom: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Type d&apos;établissement *</span>
              <select
                required
                value={form.typeEtablissement}
                onChange={(e) => setForm({ ...form, typeEtablissement: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <option value="">Choisir un type d’établissement</option>
                {ESTABLISHMENT_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              {form.typeEtablissement === 'Autre' && (
                <input
                  type="text"
                  required
                  placeholder="Précisez le type d’établissement"
                  value={otherTypeEtablissement}
                  onChange={(e) => setOtherTypeEtablissement(e.target.value)}
                  className="mt-1 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              )}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Spécialité principale *</span>
              <select
                required
                value={form.specialitePrincipale}
                onChange={(e) => setForm({ ...form, specialitePrincipale: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <option value="">Choisir une spécialité</option>
                {SPECIALTIES.map((spec) => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
              {form.specialitePrincipale === 'Autre' && (
                <input
                  type="text"
                  required
                  placeholder="Précisez la spécialité principale"
                  value={otherSpecialite}
                  onChange={(e) => setOtherSpecialite(e.target.value)}
                  className="mt-1 px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              )}
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Adresse *</span>
              <input
                type="text"
                required
                value={form.adresse}
                onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Commune *</span>
              <input
                type="text"
                required
                value={form.commune}
                onChange={(e) => setForm({ ...form, commune: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Ville *</span>
              <input
                type="text"
                required
                value={form.ville}
                onChange={(e) => setForm({ ...form, ville: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <CabinetMapPicker
              address={form.adresse}
              commune={form.commune}
              city={form.ville}
              latitude={form.latitude}
              longitude={form.longitude}
              onChange={({ latitude, longitude }) => setForm((prev) => ({ ...prev, latitude, longitude }))}
            />
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Téléphone professionnel *</span>
              <input
                type="tel"
                required
                value={form.telephonePro}
                onChange={(e) => setForm({ ...form, telephonePro: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Email professionnel *</span>
              <input
                type="email"
                required
                value={form.emailPro}
                onChange={(e) => setForm({ ...form, emailPro: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Date de création de l&apos;établissement (optionnel)</span>
              <input
                type="date"
                value={form.dateCreationEtablissement}
                onChange={(e) => setForm({ ...form, dateCreationEtablissement: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Horaires d&apos;ouverture (optionnel)</span>
              <input
                type="text"
                placeholder="Lun - Sam • 07:30 - 19:00"
                value={form.horaires}
                onChange={(e) => setForm({ ...form, horaires: e.target.value })}
                className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-label text-label-md">Responsable médico-légal (optionnel)</span>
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
                <span className="font-label text-label-md">Raison sociale *</span>
                <input
                  type="text"
                  required
                  value={form.raisonSociale}
                  onChange={(e) => setForm({ ...form, raisonSociale: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Forme juridique *</span>
                <select
                  required
                  value={form.formeJuridique}
                  onChange={(e) => setForm({ ...form, formeJuridique: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <option value="">Choisir une forme juridique</option>
                  {LEGAL_FORMS.map((jf) => (
                    <option key={jf} value={jf}>{jf}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Numéro RCCM *</span>
                <input
                  type="text"
                  required
                  value={form.numeroRccm}
                  onChange={(e) => setForm({ ...form, numeroRccm: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Numéro DFE / Compte Contribuable *</span>
                <input
                  type="text"
                  required
                  value={form.numeroDfe}
                  onChange={(e) => setForm({ ...form, numeroDfe: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Représentant légal *</span>
                <input
                  type="text"
                  required
                  value={form.representantLegal}
                  onChange={(e) => setForm({ ...form, representantLegal: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-label-md">N° d&apos;inscription à l&apos;Ordre des Médecins (optionnel)</span>
                <input
                  type="text"
                  placeholder="Ex : ONMCI-2016-1142"
                  value={form.numeroOrdre}
                  onChange={(e) => setForm({ ...form, numeroOrdre: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="inline-flex items-center gap-2 sm:col-span-2 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={sameAsResponsable}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSameAsResponsable(checked);
                    if (checked) {
                      setForm((prev) => ({
                        ...prev,
                        promoteurNom: `${prev.responsablePrenom} ${prev.responsableNom}`.trim(),
                        promoteurTelephone: prev.responsableTelephone,
                      }));
                    }
                  }}
                  className="rounded border-light-outline text-light-primary"
                />
                <span>Utiliser les coordonnées du responsable saisi à l&apos;étape 1</span>
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-label-md">Nom et prénoms du promoteur *</span>
                <input
                  type="text"
                  required
                  value={form.promoteurNom}
                  onChange={(e) => setForm({ ...form, promoteurNom: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Téléphone *</span>
                <input
                  type="text"
                  required
                  value={form.promoteurTelephone}
                  onChange={(e) => setForm({ ...form, promoteurTelephone: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">N° CNI / Passeport *</span>
                <input
                  type="text"
                  required
                  value={form.promoteurCni}
                  onChange={(e) => setForm({ ...form, promoteurCni: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-label-md">N° d&apos;inscription à l&apos;Ordre des Médecins (optionnel)</span>
                <input
                  type="text"
                  placeholder="Ex : ONMCI-2016-1142"
                  value={form.numeroOrdre}
                  onChange={(e) => setForm({ ...form, numeroOrdre: e.target.value })}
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
              <h2 className="font-headline text-headline-md">
                {isSolo ? '3. Pièces justificatives requises' : '4. Pièces justificatives requises'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Pièces à fournir pour l&apos;instruction de votre demande.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
              Liste adaptée : {form.typePromoteur === 'MORALE' ? 'Personne morale' : 'Personne physique'}
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {docs.map((doc) => {
              const selected = selectedFiles[doc.codeType] ?? null;
              return (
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
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                        selected
                          ? 'bg-light-success-container text-light-on-success-container'
                          : 'bg-light-warning-container text-light-on-warning-container'
                      }`}
                    >
                      {selected ? 'Prêt à envoyer' : 'À joindre'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-light-outline-variant px-3.5 py-2 text-sm font-medium hover:bg-muted/50 dark:border-dark-outline-variant">
                      <FileUp className="h-4 w-4 text-primary" />
                      <span>{selected ? 'Remplacer le fichier' : 'Choisir un fichier (PDF, JPG, PNG)'}</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="sr-only"
                        onChange={(e) => {
                          handleFileChange(doc.codeType, e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {selected && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono text-light-on-surface-variant">
                          {selected.name} ({formatBytesLabel(selected.size)})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleFileChange(doc.codeType, null)}
                          className="rounded p-1 text-error hover:bg-light-error-container"
                          aria-label={`Retirer ${selected.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface dark:bg-dark-surface-container-high p-3 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Formats acceptés : PDF, JPG ou PNG (10 Mo max par fichier). Les fichiers sélectionnés seront transmis automatiquement lors de la soumission ; les pièces manquantes pourront aussi être ajoutées depuis la page de suivi.
          </div>

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(isSolo ? 2 : 3)} className="px-4 py-2.5 rounded-lg border border-light-outline-variant font-label text-label-lg">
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
            <h2 className="font-headline text-headline-md">
              {isSolo ? '4. Récapitulatif avant soumission' : '5. Récapitulatif avant soumission'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Vérifiez l&apos;exactitude de vos informations avant de transmettre votre dossier.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-primary">Responsable</span>
                <button type="button" onClick={() => setStep(1)} className="text-xs font-medium text-primary hover:underline">
                  Modifier
                </button>
              </div>
              <p className="font-title text-title-md mt-1">{form.responsablePrenom} {form.responsableNom}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {form.responsableEmail} • {form.responsableTelephone}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-primary">Cabinet</span>
                <button type="button" onClick={() => setStep(2)} className="text-xs font-medium text-primary hover:underline">
                  Modifier
                </button>
              </div>
              <p className="font-title text-title-md mt-1">{form.cabinetNom}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {resolvedTypeEtablissement} • {resolvedSpecialite}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {form.adresse}, {form.commune}, {form.ville}
              </p>
              {form.latitude && form.longitude && (
                <p className="font-mono text-xs text-light-on-surface-variant">
                  Position carte : {Number(form.latitude).toFixed(5)}°, {Number(form.longitude).toFixed(5)}°
                </p>
              )}
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {form.telephonePro} • {form.emailPro}
              </p>
              {(form.horaires || form.dateCreationEtablissement) && (
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {form.horaires || '—'}{form.dateCreationEtablissement ? ` • Créé le ${form.dateCreationEtablissement}` : ''}
                </p>
              )}
            </div>
            {!isSolo && (
            <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-primary">Promoteur &amp; Juridique</span>
                <button type="button" onClick={() => setStep(3)} className="text-xs font-medium text-primary hover:underline">
                  Modifier
                </button>
              </div>
              <p className="font-title text-title-md mt-1">
                {form.typePromoteur === 'MORALE' ? `${form.raisonSociale} (${form.formeJuridique})` : form.promoteurNom}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {form.typePromoteur === 'MORALE'
                  ? `RCCM ${form.numeroRccm} • DFE ${form.numeroDfe} • Représentant : ${form.representantLegal}`
                  : `CNI ${form.promoteurCni} • Tél : ${form.promoteurTelephone}`}
                {form.numeroOrdre ? ` • Ordre : ${form.numeroOrdre}` : ''}
              </p>
            </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md">
                Pièces justificatives ({docs.filter((d) => Boolean(selectedFiles[d.codeType])).length} / {docs.length} jointe(s))
              </span>
              <button type="button" onClick={() => setStep(4)} className="text-xs font-medium text-primary hover:underline">
                Modifier
              </button>
            </div>
            {docs.map((d) => {
              const f = selectedFiles[d.codeType];
              return (
                <p key={d.codeType} className="font-body text-body-sm text-light-on-surface-variant">
                  • {d.libelle} — {f ? <span className="font-mono">{f.name} ({formatBytesLabel(f.size)})</span> : 'à fournir plus tard'}
                </p>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
            <label className="inline-flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={certified}
                onChange={(e) => setCertified(e.target.checked)}
                className="mt-0.5 rounded border-light-outline text-light-primary"
              />
              <span className="font-body text-body-sm">
                Je certifie sur l&apos;honneur l&apos;exactitude des informations et m&apos;engage à fournir des pièces authentiques.
              </span>
            </label>
            <label className="inline-flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cguAccepted}
                onChange={(e) => setCguAccepted(e.target.checked)}
                className="mt-0.5 rounded border-light-outline text-light-primary"
              />
              <span className="font-body text-body-sm">
                J&apos;accepte les conditions générales d&apos;utilisation et la politique de confidentialité de MonCabinet.
              </span>
            </label>
          </div>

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
            <div className="col-span-2 flex items-center justify-between gap-3">
              <div>
                <span className="font-label text-label-md text-light-on-surface-variant">Numéro de dossier (à conserver)</span>
                <p className="font-mono text-mono-md font-semibold">{createdDossier.numeroDossier}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyDossierCode(createdDossier.numeroDossier)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-light-outline-variant px-3 py-1.5 text-xs font-medium hover:bg-muted dark:border-dark-outline-variant"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? 'Copié' : 'Copier'}
              </button>
            </div>
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant">Établissement</span>
              <p className="font-body text-body-md">{createdDossier.cabinetNom}</p>
            </div>
            <div>
              <span className="font-label text-label-md text-light-on-surface-variant">Statut</span>
              <p className={`font-label text-label-md ${createdDossier.statut === 'DOCUMENTS_MANQUANTS' ? 'text-warning' : 'text-primary'}`}>
                {createdDossier.statut === 'DOCUMENTS_MANQUANTS' ? 'Documents manquants' : 'Soumis — en attente'}
              </p>
            </div>
            <div className="col-span-2">
              <span className="font-label text-label-md text-light-on-surface-variant">Prochaine étape</span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {createdDossier.statut === 'DOCUMENTS_MANQUANTS'
                  ? 'Complétez les pièces manquantes depuis la page de suivi.'
                  : 'Votre dossier est complet. Il va être instruit par MonCabinet.'}
              </p>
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
              </>
            )}
            </>
            )}
            </div>
        </section>
      </div>
    </main>
  );
};
