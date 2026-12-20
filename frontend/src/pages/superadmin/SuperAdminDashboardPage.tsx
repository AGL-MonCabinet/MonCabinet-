import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  ClipboardCheck,
  CreditCard,
  LifeBuoy,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatFcfa } from '../../lib/format';
import type { SuperAdminDashboard } from '../../types/api';
import { DossierStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function SuperAdminDashboardPage() {
  const [data, setData] = useState<SuperAdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<SuperAdminDashboard>('/api/super-admin/dashboard');
      setData(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading && !data) return <Skeleton className="h-96 w-full" />;
  if (error || !data) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-6 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-violet/10 px-3 py-1 text-xs font-bold text-brand-violet">
            Gouvernance Plateforme MonCabinet CI
          </span>
          <h1 className="mt-2 font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Super Administration Plateforme
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Supervision des établissements agréés, contrôle des dossiers de conformité et revenus SaaS.
          </p>
        </div>
        <Link to="/super-admin/verifications">
          <Button variant="primary" icon={<ClipboardCheck className="h-4 w-4" />}>
            File des vérifications ({data.dossiersEnAttente})
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Établissements actifs" value={String(data.etablissementsActifs)} icon={Building2} />
        <StatCard label="Dossiers en attente" value={String(data.dossiersEnAttente)} icon={ClipboardCheck} highlight />
        <StatCard label="Revenus abonnements" value={formatFcfa(data.revenusAbonnementsFcfa)} icon={CreditCard} />
        <StatCard label="Tickets ouverts" value={String(data.ticketsOuverts)} icon={LifeBuoy} />
        <StatCard label="Utilisateurs totaux" value={String(data.totalUtilisateurs)} icon={Users} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-surface overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-light-border px-5 py-4 dark:border-dark-border">
            <h2 className="font-display text-base font-bold">Dernières demandes d'agrément</h2>
            <Link
              to="/super-admin/verifications"
              className="inline-flex items-center gap-1 text-xs font-semibold text-light-primary hover:underline dark:text-dark-primary"
            >
              Tout voir <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {data.dernieresDemandes.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="font-mono text-xs font-bold text-brand-violet">{d.numeroDossier}</p>
                  <p className="text-sm font-bold">{d.cabinetNom}</p>
                  <p className="text-xs text-light-text-muted">
                    {d.typeEtablissement} · {d.commune}, {d.ville} · {formatDateFr(d.dateSoumission)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <DossierStatusBadge statut={d.statut} />
                  <Link to={`/super-admin/etablissements/${d.cabinetId}`}>
                    <Button size="sm" variant="secondary">
                      Inspecter
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="font-display text-base font-bold">Couverture territoriale</h2>
          <p className="mb-4 text-xs text-light-text-secondary">Établissements enregistrés par ville</p>
          <div className="space-y-3">
            {data.repartitionParVille.map((v) => (
              <div
                key={v.ville}
                className="flex items-center justify-between rounded-xl bg-light-surface-2 px-3.5 py-2.5 text-sm dark:bg-dark-surface-2"
              >
                <span className="font-medium">{v.ville}</span>
                <span className="font-mono font-bold text-light-primary dark:text-dark-primary">{v.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: string;
  icon: typeof Building2;
  highlight?: boolean;
}) {
  return (
    <div className="card-surface p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-light-text-secondary">{label}</span>
        <Icon className={`h-4 w-4 ${highlight ? 'text-amber-500' : 'text-brand-violet'}`} />
      </div>
      <p className="mt-2 font-mono text-xl font-semibold text-light-text-primary dark:text-dark-text-primary">
        {value}
      </p>
    </div>
  );
}
