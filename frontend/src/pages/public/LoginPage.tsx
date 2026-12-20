import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';
import { AuthSplitLayout } from '../../components/auth/AuthSplitLayout';
import { apiFetch, ApiClientError } from '../../lib/api';
import { DEMO_ACCESS_TOKEN, DEMO_PATIENT_ACCESS_TOKEN, useAuthStore } from '../../stores/authStore';
import { AuthResponse, CabinetSummary } from '../../types/api';
import { toast } from '../../stores/toastStore';

const DEMO_MODE_ENABLED = import.meta.env.DEV;

const QUICK_PRESETS = [
  { label: 'Patient', email: 'awa@patient.ci', password: 'Patient2026!', slug: 'horizon-abidjan' },
  { label: 'Super Admin', email: 'superadmin@moncabinet.ci', password: 'SuperAdmin2026!', slug: '' },
  { label: 'Praticien', email: 'dr.diallo@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
  { label: 'Responsable', email: 'gerant@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
  { label: 'Secrétaire', email: 'secretaire@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
  { label: 'Caissière', email: 'caisse@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
] as const;

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cabinetSlug, setCabinetSlug] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: cabinets = [] } = useQuery({
    queryKey: ['public-cabinets'],
    queryFn: () => apiFetch<CabinetSummary[]>('/api/public/cabinets'),
  });
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (DEMO_MODE_ENABLED && email.trim().toLowerCase() === 'awa@patient.ci' && password === 'Patient2026!') {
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
      navigate('/patient', { replace: true });
      return;
    }
    if (DEMO_MODE_ENABLED && !email.trim() && !password.trim()) {
      setSession({
        accessToken: DEMO_ACCESS_TOKEN,
        refreshToken: DEMO_ACCESS_TOKEN,
        expiresInMs: 60 * 60 * 1000,
        user: {
          id: 0,
          cabinetId: 0,
          cabinetSlug: 'cabinet-les-palmiers',
          cabinetNom: 'Cabinet Médical Les Palmiers',
          nom: 'Koné',
          prenom: 'Awa',
          nomComplet: 'Awa Koné',
          email: 'test@moncabinet.local',
          telephone: '',
          roles: ['RESPONSABLE'],
          praticienId: null,
          patientId: null,
        },
      });
      toast.success('Mode test activé', 'Connexion de démonstration ouverte.');
      navigate('/pro/dashboard', { replace: true });
      return;
    }

    setLoading(true);
    try {
      const auth = await apiFetch<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          cabinetSlug: cabinetSlug.trim() || null,
        }),
      });
      if (auth.user.roles.length === 1 && auth.user.roles.includes('PATIENT')) {
        navigate('/espace-patient-acces', { replace: true });
        return;
      }

      setSession(auth);
      toast.success('Connexion réussie', `Bienvenue, ${auth.user.nomComplet}`);

      if (auth.user.roles.includes('SUPER_ADMIN')) {
        navigate('/super-admin');
      } else {
        navigate('/pro/dashboard');
      }
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Identifiants invalides.';
      setErrorMsg(msg);
      toast.error('Échec de connexion', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout audience="cabinet">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-7 space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-light-primary-container px-3 py-1.5 font-label text-label-sm text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
            <span className="h-2 w-2 rounded-full bg-brand-green" />
            Espace professionnel sécurisé
          </span>
          <div className="space-y-2">
            <h1 className="font-headline text-headline-lg">Connexion au cabinet</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Connectez-vous avec les identifiants fournis par votre établissement.
            </p>
            {DEMO_MODE_ENABLED && (
              <div className="space-y-2 rounded-xl bg-light-surface-container p-3 dark:bg-dark-surface-container">
                <p role="status" className="font-body text-body-sm text-light-primary dark:text-dark-primary">
                  Mode test local : soumettez à vide pour la démo rapide, ou choisissez un profil réel (y compris Super Admin) :
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setEmail(preset.email);
                        setPassword(preset.password);
                        setCabinetSlug(preset.slug);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        email === preset.email
                          ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-bg'
                          : 'bg-light-surface text-light-on-surface hover:bg-light-primary-container dark:bg-dark-surface-container-low dark:text-dark-on-surface'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <form noValidate={DEMO_MODE_ENABLED} onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Cabinet</span>
            <select
              value={cabinetSlug}
              onChange={(e) => setCabinetSlug(e.target.value)}
              className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-4 py-3 text-body-md focus:border-light-primary focus:outline-none focus:ring-4 focus:ring-light-primary/10 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
            >
              <option value="">Sélectionner si votre adresse est liée à plusieurs cabinets</option>
              {cabinets.map((cabinet) => (
                <option key={cabinet.slug} value={cabinet.slug}>
                  {cabinet.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md">Adresse e-mail professionnelle</span>
            <div className="relative flex items-center">
              <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-light-outline" aria-hidden="true" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface py-3 pl-10 pr-4 text-body-md focus:border-light-primary focus:outline-none focus:ring-4 focus:ring-light-primary/10 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md">Mot de passe</span>
              <button
                type="button"
                onClick={() => setForgotOpen((v) => !v)}
                className="font-label text-label-sm text-light-primary hover:underline dark:text-dark-primary"
              >
                Mot de passe oublié ?
              </button>
            </div>
            <div className="relative flex items-center">
              <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-light-outline" aria-hidden="true" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface py-3 pl-10 pr-12 text-body-md focus:border-light-primary focus:outline-none focus:ring-4 focus:ring-light-primary/10 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-3.5 text-light-outline transition-colors hover:text-light-on-surface"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {forgotOpen && (
            <div className="rounded-xl bg-light-primary-container p-3 font-body text-body-sm text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container">
              Un lien de réinitialisation sécurisé peut être demandé au responsable de votre cabinet ou au support plateforme.
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="rounded-xl bg-light-error-container p-3 font-body text-body-sm text-light-on-error-container">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-light-primary px-4 py-3.5 font-label text-label-lg text-light-on-primary transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 dark:bg-dark-primary dark:text-dark-on-primary"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
            {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </form>

        <div className="mt-7 flex flex-col gap-3 border-t border-light-outline-variant pt-5 font-label text-label-sm dark:border-dark-outline-variant">
          <Link to="/espace-patient-acces" className="text-light-primary hover:underline dark:text-dark-primary">
            Vous êtes patient ? Accès par code SMS
          </Link>
          <Link to="/inscription-cabinet" className="text-light-on-surface-variant hover:underline dark:text-dark-on-surface-variant">
            Pas encore inscrit ? Créer un dossier cabinet
          </Link>
          <Link to="/cabinets" className="text-light-on-surface-variant hover:underline dark:text-dark-on-surface-variant">
            Découvrir l&apos;espace cabinet
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
};
