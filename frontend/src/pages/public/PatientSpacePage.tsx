import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Smartphone } from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { apiFetch, ApiClientError } from '../../lib/api';
import { DEMO_PATIENT_ACCESS_TOKEN, useAuthStore } from '../../stores/authStore';
import { AuthResponse, CabinetSummary, SendSmsCodeResponse } from '../../types/api';
import { toast } from '../../stores/toastStore';
import CodeSlots, { type CodeSlotsStatus } from '../../components/ui/CodeSlots';

const fieldClass =
  'w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-body-md text-zinc-950 transition-colors placeholder:text-zinc-400 focus:border-[#1B787B] focus:outline-none focus:ring-4 focus:ring-[#1B787B]/10 dark:border-zinc-800 dark:bg-[#141517] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-[#76dcb4] dark:focus:ring-[#76dcb4]/10';

export const PatientSpacePage: React.FC = () => {
  const { user, setSession } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const isRegistration = location.pathname === '/inscription-patient';

  const [step, setStep] = useState<1 | 2>(1);
  const [telephone, setTelephone] = useState('+225 ');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [consentement, setConsentement] = useState(false);
  const [code, setCode] = useState('');
  const [codeStatus, setCodeStatus] = useState<CodeSlotsStatus>('idle');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { data: cabinets = [] } = useQuery({
    queryKey: ['public-cabinets'],
    queryFn: () => apiFetch<CabinetSummary[]>('/api/public/cabinets'),
  });
  const cabinetSlug = searchParams.get('cabinet') || cabinets[0]?.slug || '';

  if (user && user.roles.includes('PATIENT')) {
    const next = searchParams.get('next');
    return <Navigate to={next?.startsWith('/patient') ? next : '/patient'} replace />;
  }

  const enterDemoPatientSpace = () => {
    setSession({
      accessToken: DEMO_PATIENT_ACCESS_TOKEN,
      refreshToken: DEMO_PATIENT_ACCESS_TOKEN,
      expiresInMs: 60 * 60 * 1000,
      user: {
        id: 50,
        cabinetId: 1,
        cabinetSlug: 'horizon-abidjan',
        cabinetNom: 'Cabinet Médical Horizon',
        nom: 'Koné',
        prenom: 'Awa',
        nomComplet: 'Awa Koné',
        email: 'awa@patient.ci',
        telephone: '+225 07 11 22 33 44',
        roles: ['PATIENT'],
        praticienId: null,
        patientId: 10,
      },
    });
    toast.success('Mode patient activé', 'Accès de démonstration ouvert.');
    const next = searchParams.get('next');
    navigate(next?.startsWith('/patient') ? next : '/patient', { replace: true });
  };

  const requestCode = async () => {
    if (!cabinetSlug || !telephone.trim()) {
      toast.error('Numéro requis', 'Saisissez votre numéro de téléphone pour recevoir le code.');
      return;
    }
    if (isRegistration && (!nom.trim() || !prenom.trim() || !email.includes('@') || !consentement)) {
      toast.error('Inscription incomplète', 'Renseignez vos informations et acceptez le traitement des données.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiFetch<SendSmsCodeResponse>(`/api/public/cabinets/${cabinetSlug}/sms-code`, {
        method: 'POST',
        body: JSON.stringify({ telephone, email: isRegistration ? email : undefined }),
      });
      setDevCode(response.devCodePreview);
      setCode(response.devCodePreview || '');
      setCodeStatus('idle');
      setStep(2);
      toast.success('Code envoyé', response.message);
    } catch (error) {
      toast.error('Erreur', error instanceof ApiClientError ? error.message : 'Envoi impossible.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (step === 1) {
      await requestCode();
      return;
    }
    if (!code.trim()) {
      toast.error('Code requis', 'Saisissez le code reçu par SMS.');
      return;
    }

    setLoading(true);
    try {
      const auth = await apiFetch<AuthResponse>(
        `/api/public/cabinets/${cabinetSlug}/${isRegistration ? 'patient-registration' : 'patient-session'}`,
        {
          method: 'POST',
          body: JSON.stringify(
            isRegistration
              ? { nom, prenom, telephone, email, code, consentementDonnees: consentement }
              : { telephone, code }
          ),
        }
      );
      setCodeStatus('success');
      setSession(auth);
      toast.success(isRegistration ? 'Compte patient créé' : 'Espace patient ouvert', `Bonjour ${auth.user.prenom}`);
      const next = searchParams.get('next');
      navigate(next?.startsWith('/patient') ? next : '/patient', { replace: true });
    } catch (error) {
      setCodeStatus('error');
      toast.error('Connexion impossible', error instanceof ApiClientError ? error.message : 'Code invalide.');
    } finally {
      setLoading(false);
    }
  };

  const stepTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AuthSplitLayout audience="patient">
      <div className="mx-auto w-full max-w-lg">
        {/* React Bits inspired segmented step pill (concentric: track 16px, p-1 = 4px -> pill 12px) */}
        <nav
          aria-label="Progression de l’authentification"
          className="mb-7 grid grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1 dark:bg-white/[0.06]"
        >
          {[
            { id: 1 as const, label: isRegistration ? 'Vos informations' : 'Votre numéro' },
            { id: 2 as const, label: 'Code SMS' },
          ].map((stage) => {
            const isActive = step === stage.id;
            const isDone = step > stage.id;
            const canClick = stage.id === 1 && step === 2;

            return (
              <button
                key={stage.id}
                type="button"
                disabled={!canClick}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => {
                  if (!canClick) return;
                  setStep(1);
                  setCode('');
                  setCodeStatus('idle');
                  setDevCode(null);
                }}
                className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                  canClick ? 'cursor-pointer' : 'cursor-default'
                } ${
                  isActive
                    ? 'text-zinc-950 dark:text-zinc-50'
                    : isDone
                      ? 'text-[#1B787B] hover:text-zinc-950 dark:text-[#76dcb4] dark:hover:text-zinc-50'
                      : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="patient-auth-step-pill"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-black/[0.04] dark:bg-[#1a1c1e] dark:ring-white/[0.08]"
                  />
                )}
                <span
                  className={`relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                    isDone
                      ? 'bg-[#1B787B] text-white dark:bg-[#76dcb4] dark:text-[#07110d]'
                      : isActive
                        ? 'bg-[#1B787B]/12 text-[#1B787B] dark:bg-[#76dcb4]/15 dark:text-[#76dcb4]'
                        : 'bg-zinc-200/80 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {isDone ? <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" /> : stage.id}
                </span>
                <span className="relative z-10 truncate">{stage.label}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.form
              key="step-1"
              onSubmit={handleSubmit}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={stepTransition}
              className="space-y-6"
            >
              <div className="space-y-1.5">
                <h1 className="font-headline text-headline-lg tracking-tight text-zinc-950 dark:text-zinc-50">
                  {isRegistration ? 'Créer mon espace' : 'Mon espace patient'}
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {isRegistration
                    ? 'Renseignez vos coordonnées pour recevoir votre code.'
                    : 'Saisissez votre numéro pour recevoir un code par SMS.'}
                </p>
              </div>

              <div className="space-y-4">
                {isRegistration && (
                  <>
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Nom</span>
                        <input
                          required
                          value={nom}
                          onChange={(event) => setNom(event.target.value)}
                          className={fieldClass}
                          autoComplete="family-name"
                        />
                      </label>
                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Prénom</span>
                        <input
                          required
                          value={prenom}
                          onChange={(event) => setPrenom(event.target.value)}
                          className={fieldClass}
                          autoComplete="given-name"
                        />
                      </label>
                    </div>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Adresse e-mail</span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className={fieldClass}
                        autoComplete="email"
                      />
                    </label>
                  </>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Numéro de téléphone</span>
                  <div className="relative">
                    <Smartphone
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                      aria-hidden="true"
                    />
                    <input
                      type="tel"
                      required
                      value={telephone}
                      onChange={(event) => {
                        const value = event.target.value;
                        setTelephone(value.startsWith('+225 ') ? value : `+225 ${value.replace(/^\+225\s*/, '')}`);
                      }}
                      className={`${fieldClass} pl-10 font-mono tabular-nums`}
                      placeholder="+225 07 00 00 00 00"
                      autoComplete="tel"
                    />
                  </div>
                </label>

                {isRegistration && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-zinc-50 p-3.5 dark:bg-white/[0.03]">
                    <input
                      type="checkbox"
                      checked={consentement}
                      onChange={(event) => setConsentement(event.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#1B787B]"
                    />
                    <span className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      J’accepte la création de mon dossier patient et le traitement de mes données de suivi.
                    </span>
                  </label>
                )}
              </div>

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={loading || !cabinetSlug}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B787B] px-5 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#166366] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B787B] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6]"
                >
                  {loading ? 'Envoi du code...' : 'Recevoir mon code'}
                  {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>

                {import.meta.env.DEV && (
                  <button
                    type="button"
                    onClick={enterDemoPatientSpace}
                    className="w-full rounded-xl py-2.5 text-center text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
                  >
                    Accès de démonstration patient
                  </button>
                )}
              </div>

              <p className="pt-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
                {isRegistration ? 'Déjà inscrit ? ' : 'Première visite ? '}
                <Link
                  to={
                    isRegistration
                      ? `/espace-patient-acces?cabinet=${encodeURIComponent(cabinetSlug)}`
                      : `/inscription-patient?cabinet=${encodeURIComponent(cabinetSlug)}`
                  }
                  className="font-semibold text-[#1B787B] hover:underline dark:text-[#76dcb4]"
                >
                  {isRegistration ? 'Se connecter' : 'Créer un compte'}
                </Link>
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="step-2"
              onSubmit={handleSubmit}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={stepTransition}
              className="space-y-8"
            >
              <div className="space-y-1.5 text-center">
                <h1 className="font-headline text-headline-lg tracking-tight text-zinc-950 dark:text-zinc-50">
                  Entrez le code
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Envoyé au <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">{telephone}</span>
                </p>
              </div>

              <div className="flex flex-col items-center gap-4">
                <CodeSlots
                  length={6}
                  value={code}
                  status={codeStatus}
                  onChange={(nextCode) => {
                    setCode(nextCode);
                    setCodeStatus('idle');
                  }}
                  slotSize={60}
                  gap={8}
                  radius={14}
                  bounce={0.2}
                  settle={0.3}
                  rise={8}
                  cascade={20}
                  mask={false}
                  caret
                  outcome="accept"
                  disabled={loading}
                  autoFocus={!devCode}
                  ariaLabel="Code de vérification SMS à 6 chiffres"
                />

                {devCode && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Code démo : <strong className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{devCode}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setCode('');
                      setCodeStatus('idle');
                      setDevCode(null);
                    }}
                    className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-white/[0.04]"
                    aria-label="Retour"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="submit"
                    disabled={loading || code.length < 6}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B787B] px-5 text-sm font-semibold text-white transition-all hover:bg-[#166366] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B787B] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6]"
                  >
                    {loading ? 'Vérification...' : isRegistration ? 'Créer mon espace' : 'Continuer'}
                    {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={requestCode}
                  disabled={loading}
                  className="w-full py-1 text-center text-xs font-medium text-zinc-500 transition-colors hover:text-[#1B787B] disabled:opacity-50 dark:text-zinc-400 dark:hover:text-[#76dcb4]"
                >
                  Renvoyer le code
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </AuthSplitLayout>
  );
};
