import { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { DashboardOverview } from '../../types/api';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function RapportsPage() {
  const [period, setPeriod] = useState<'30D' | '90D'>('30D');
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (p = period) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardOverview>(`/api/dashboard/overview?period=${p}`);
      setData(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(period);
  }, [period]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Date/Periode', 'Recettes FCFA', 'Consultations'],
      ...data.evolutionCa.map((pt, idx) => [
        pt.label,
        String(pt.value),
        String(data.consultationsParJour[idx]?.value ?? 0),
      ]),
    ];
    const csv = rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-moncabinet-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-light-primary/10 text-light-primary dark:bg-dark-primary/15 dark:text-dark-primary">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
              Rapports & Statistiques du Cabinet
            </h1>
            <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
              Performance financière, assiduité patients et productivité par praticien.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-light-border bg-light-surface-2 p-1 dark:border-dark-border dark:bg-dark-surface-2">
            {(['30D', '90D'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  period === p ? 'bg-light-primary text-white' : 'text-light-text-secondary dark:text-dark-text-secondary'
                }`}
              >
                {p === '30D' ? '30 derniers jours' : '90 derniers jours'}
              </button>
            ))}
          </div>
          <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
            Export CSV
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <Skeleton className="h-96 w-full" />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-5">
            <h2 className="mb-4 font-display text-base font-bold">Chiffre d'affaires & Encaissements</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.evolutionCa}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatFcfa(v)} />
                  <Line type="monotone" dataKey="value" name="CA (FCFA)" stroke="#1B787B" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface p-5">
            <h2 className="mb-4 font-display text-base font-bold">Présence vs Absences</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.presenceVsAbsence}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="value" name="Présents" fill="#2F8A8D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="secondaryValue" name="Absences / Annulés" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface p-5 lg:col-span-2">
            <h2 className="mb-4 font-display text-base font-bold">Activité comparée par praticien</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.repartitionPraticiens.map((pr, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-light-border bg-light-surface-2/60 p-4 dark:border-dark-border dark:bg-dark-surface-2/60"
                >
                  <div>
                    <p className="font-semibold">{pr.praticienNom}</p>
                    <p className="text-xs text-light-text-muted dark:text-dark-text-muted">{pr.specialite}</p>
                  </div>
                  <span className="font-mono text-xl font-semibold text-light-primary dark:text-dark-primary">
                    {pr.consultations}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
