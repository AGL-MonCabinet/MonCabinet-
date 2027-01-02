import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, Smartphone } from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { apiFetch, ApiClientError } from '../../lib/api';
import { DEMO_PATIENT_ACCESS_TOKEN, useAuthStore } from '../../stores/authStore';
import { AuthResponse, CabinetSummary, SendSmsCodeResponse } from '../../types/api';
import { toast } from '../../stores/toastStore';

const fieldClass =
  'w-full rounded-xl border border-light-outline-variant bg-light-surface px-4 py-3 text-body-md transition-colors placeholder:text-light-outline focus:border-light-primary focus:outline-none focus:ring-4 focus:ring-light-primary/10 dark:border-dark-outline-variant dark:bg-dark-surface-container-low';

export const PatientSpacePage: React.FC = () => {
  const { user, setSession } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isRegistration = location.pathname === '/inscription-patient';

  const [step, setStep] = useState<1 | 2>(1);
  const [telephone, setTelephone] = useState('+225 ');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [consentement, setConsentement] = useState(false);
  const [code, setCode] = useState('');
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
        email: 'awa.kone@exemple.ci',
        telephone: '+225 07 48 12 34 56',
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
      setSession(auth);
      toast.success(isRegistration ? 'Compte patient créé' : 'Espace patient ouvert', `Bonjour ${auth.user.prenom}`);
      const next = searchParams.get('next');
      navigate(next?.startsWith('/patient') ? next : '/patient', { replace: true });
    } catch (error) {
      toast.error('Connexion impossible', error instanceof ApiClientError ? error.message : 'Code invalide.');
    } finally {
      setLoading(false);
    }
  };

  const title = isRegistration ? 'Créer mon espace patient' : 'Mon espace patient';

  return (
    <AuthSplitLayout audience="patient">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-7 space-y-3">
          <div className="space-y-2">
            <h1 className="font-headline text-headline-lg">{title}</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isRegistration
                ? 'Quelques informations pour créer votre espace et préparer votre suivi.'
                : 'Retrouvez vos rendez-vous et votre dossier médical en toute simplicité.'}
            </p>
          </div>
        </div>

        {import.meta.env.DEV && (
          <button
            type="button"
            onClick={enterDemoPatientSpace}
            className="mb-5 w-full rounded-xl border border-light-primary/20 bg-light-primary-container px-4 py-3 text-left font-label text-label-md text-light-on-primary-container transition hover:-translate-y-0.5 hover:shadow-sm dark:border-dark-primary/20 dark:bg-dark-primary-container dark:text-dark-on-primary-container"
          >
            Accès de démonstration patient
            <span className="mt-1 block font-body text-body-sm opacity-80">
              Accéder directement aux rendez-vous, établissements et dossiers simulés.
            </span>
          </button>
        )}

        <div className="mb-7 flex items-center gap-3" aria-label="Progression de l’authentification">
          {[1, 2].map((stage) => (
            <React.Fragment key={stage}>
              <div
                aria-current={step === stage ? 'step' : undefined}
                className={`flex items-center gap-2 font-label text-label-sm ${
                  step >= stage
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-label-sm ${
                    step >= stage
                      ? 'border-light-primary bg-light-primary text-white dark:border-dark-primary dark:bg-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {step > stage ? <Check className="h-4 w-4" aria-hidden="true" /> : stage}
                </span>
                <span>{stage === 1 ? (isRegistration ? 'Vos informations' : 'Votre numéro') : 'Code SMS'}</span>
              </div>
              {stage === 1 && <div className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />}
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 1 ? (
            <div className="space-y-4">
              {isRegistration && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md">Nom</span>
                      <input required value={nom} onChange={(event) => setNom(event.target.value)} className={fieldClass} autoComplete="family-name" />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md">Prénom</span>
                      <input required value={prenom} onChange={(event) => setPrenom(event.target.value)} className={fieldClass} autoComplete="given-name" />
                    </label>
                  </div>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md">Adresse e-mail</span>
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
                <span className="font-label text-label-md">Numéro de téléphone</span>
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" aria-hidden="true" />
                  <input
                    type="tel"
                    required
                    value={telephone}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTelephone(value.startsWith('+225 ') ? value : `+225 ${value.replace(/^\+225\s*/, '')}`);
                    }}
                    className={`${fieldClass} pl-10`}
                    placeholder="+225 07 00 00 00 00"
                    autoComplete="tel"
                  />
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Nous vous enverrons un code de vérification par SMS.
                </span>
              </label>

              {isRegistration && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-light-outline-variant bg-light-surface p-3.5 dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
                  <input
                    type="checkbox"
                    checked={consentement}
                    onChange={(event) => setConsentement(event.target.checked)}
                    className="mt-1 h-4 w-4 accent-light-primary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    J’accepte la création de mon dossier patient dans cet établissement et le traitement des données nécessaires à mon suivi.
                  </span>
                </label>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
                <p className="font-label text-label-md">Code envoyé au</p>
                <p className="mt-1 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {telephone} · {cabinets.find((cabinet) => cabinet.slug === cabinetSlug)?.nom}
                </p>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Code de vérification à 6 chiffres</span>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`${fieldClass} font-mono text-center text-headline-sm tracking-[0.35em]`}
                  placeholder="••••••"
                />
              </label>
              {devCode && (
                <p className="rounded-xl bg-light-primary-container p-3 font-body text-body-sm text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
                  Code de démonstration : <strong className="font-mono">{devCode}</strong>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            {step === 2 && (
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setCode('');
                  setDevCode(null);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-light-outline-variant px-4 py-3 font-label text-label-md transition-colors hover:bg-light-surface-container dark:border-dark-outline-variant dark:hover:bg-dark-surface-container"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Retour
              </button>
            )}
            <button
              type="submit"
              disabled={loading || (step === 1 && !cabinetSlug)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-violet px-5 py-3.5 font-label text-label-lg text-white transition-all hover:-translate-y-0.5 hover:bg-brand-violet/90 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? step === 1
                  ? 'Envoi du code...'
                  : 'Vérification...'
                : step === 1
                  ? 'Recevoir mon code'
                  : isRegistration
                    ? 'Vérifier et créer mon espace'
                    : 'Valider et accéder à mon espace'}
              {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {step === 2 && (
            <button
              type="button"
              onClick={requestCode}
              disabled={loading}
              className="w-full font-label text-label-md text-light-primary hover:underline disabled:opacity-50 dark:text-dark-primary"
            >
              Renvoyer le code
            </button>
          )}
        </form>

        <p className="mt-7 border-t border-light-outline-variant pt-5 text-center font-body text-body-sm text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant">
          {isRegistration ? 'Déjà inscrit ? ' : 'Première visite ? '}
          <Link
            to={isRegistration
              ? `/espace-patient-acces?cabinet=${encodeURIComponent(cabinetSlug)}`
              : `/inscription-patient?cabinet=${encodeURIComponent(cabinetSlug)}`}
            className="font-label text-light-primary hover:underline dark:text-dark-primary"
          >
            {isRegistration ? 'Connectez-vous par SMS.' : 'Créez un compte patient.'}
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
};
