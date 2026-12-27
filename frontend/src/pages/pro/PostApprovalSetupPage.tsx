import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Rocket } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { OnboardingChecklist } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../components/ui/Toast';

export function PostApprovalSetupPage() {
  const [checklist, setChecklist] = useState<OnboardingChecklist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<OnboardingChecklist>('/api/admin/onboarding-checklist');
      setChecklist(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleStep = async (field: 'infoOk' | 'horairesOk' | 'equipeOk' | 'tarifsOk') => {
    if (!checklist) return;
    const next = {
      infoOk: checklist.infoOk,
      horairesOk: checklist.horairesOk,
      equipeOk: checklist.equipeOk,
      tarifsOk: checklist.tarifsOk,
      [field]: !checklist[field],
    };
    try {
      const updated = await apiFetch<OnboardingChecklist>('/api/admin/onboarding-checklist', {
        method: 'PUT',
        body: JSON.stringify(next),
      });
      setChecklist(updated);
      toast.success('Progression enregistrée', `${updated.completedCount}/${updated.totalCount} étapes complétées`);
    } catch (err) {
      toast.error('Mise à jour impossible', (err as Error).message);
    }
  };

  if (loading && !checklist) return <Skeleton className="h-72 w-full" />;
  if (error || !checklist) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  const pct = Math.round((checklist.completedCount / Math.max(1, checklist.totalCount)) * 100);

  const steps: {
    key: 'infoOk' | 'horairesOk' | 'equipeOk' | 'tarifsOk';
    title: string;
    desc: string;
    link: string;
    cta: string;
  }[] = [
    {
      key: 'infoOk',
      title: '1. Identité, adresse & vitrine publique',
      desc: 'Vérifiez le slogan, l’adresse complète et le numéro d’accueil visibles sur votre portail patient.',
      link: '/pro/parametres',
      cta: 'Configurer le cabinet',
    },
    {
      key: 'horairesOk',
      title: '2. Horaires & Génération des créneaux',
      desc: 'Définissez vos plages d’ouverture et générez les premiers créneaux réservables.',
      link: '/pro/agenda',
      cta: 'Ouvrir l’agenda',
    },
    {
      key: 'equipeOk',
      title: '3. Équipe médicale & Collaborateurs',
      desc: 'Ajoutez vos médecins, secrétaires et caissières avec leurs rôles dédiés.',
      link: '/pro/personnel',
      cta: 'Gérer l’équipe',
    },
    {
      key: 'tarifsOk',
      title: '4. Motifs de RDV & Nomenclature tarifaire',
      desc: 'Paramétrez les consultations et actes facturables pour le secrétariat et la caisse.',
      link: '/pro/services',
      cta: 'Définir les tarifs',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-primary p-6 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Rocket className="h-3.5 w-3.5" /> Mise en service guidée
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold">
              Votre établissement est approuvé !
            </h1>
            <p className="mt-1 text-sm text-white">
              Finalisez ces 4 étapes clés pour accueillir vos premiers patients sur MonCabinet.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur">
            <p className="font-mono text-3xl font-semibold">{pct}%</p>
            <p className="text-xs text-white">
              {checklist.completedCount} / {checklist.totalCount} complétées
            </p>
          </div>
        </div>
        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-white transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((st) => {
          const done = checklist[st.key];
          return (
            <div
              key={st.key}
              className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => void toggleStep(st.key)}
                  className="mt-0.5 text-light-primary transition-transform hover:scale-110 dark:text-dark-primary"
                  title="Basculer l'état de l'étape"
                >
                  {done ? (
                    <CheckCircle2 className="h-6 w-6 text-brand-green dark:text-brand-green-light" />
                  ) : (
                    <Circle className="h-6 w-6 text-light-text-muted dark:text-dark-text-muted" />
                  )}
                </button>
                <div>
                  <h2
                    className={`font-display text-base font-bold ${
                      done ? 'line-through text-light-text-muted dark:text-dark-text-muted' : 'text-light-text-primary dark:text-dark-text-primary'
                    }`}
                  >
                    {st.title}
                  </h2>
                  <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">{st.desc}</p>
                </div>
              </div>
              <Link to={st.link}>
                <Button size="sm" variant={done ? 'secondary' : 'primary'}>
                  {st.cta} <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
