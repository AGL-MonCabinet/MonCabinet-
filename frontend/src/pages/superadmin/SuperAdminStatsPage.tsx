import { useEffect, useState } from 'react';
import { Activity, Building2, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { PlatformStats } from '../../types/api';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function SuperAdminStatsPage() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PlatformStats>('/api/super-admin/stats');
      setStats(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading && !stats) return <Skeleton className="h-96 w-full" />;
  if (error || !stats) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Statistiques Globales Plateforme
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Indicateurs consolidés de croissance réseau, consultations et couverture géographique.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-light-text-secondary dark:text-dark-text-secondary">
            <span>Consultations plateforme</span>
            <Activity className="h-4 w-4 text-light-primary" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{stats.totalConsultationsPlateforme}</p>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-light-text-secondary dark:text-dark-text-secondary">
            <span>Patients uniques indexés</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{stats.patientsUniquesPlateforme}</p>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs text-light-text-secondary dark:text-dark-text-secondary">
            <span>Établissements enregistrés</span>
            <Building2 className="h-4 w-4 text-brand-green" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{stats.totalEtablissements}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="mb-4 font-display text-base font-bold">Revenus mensuels SaaS (FCFA)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.activiteMensuelle}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatFcfa(v)} />
                <Area type="monotone" dataKey="revenusFcfa" name="Revenus" stroke="#1B787B" fill="#1B787B" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="mb-4 font-display text-base font-bold">Répartition géographique par ville</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.repartitionVilles}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="ville" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Établissements" fill="#1B787B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
