import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatFcfa } from '../../lib/format';
import type { SuperAdminDashboard } from '../../types/api';
import { DossierStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/DataFeedback';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/shadcn/card';
import { Skeleton } from '../../components/ui/shadcn/skeleton';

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

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-9 w-56" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <div className="grid gap-4 lg:grid-cols-7">
          <Skeleton className="h-80 rounded-xl lg:col-span-4" />
          <Skeleton className="h-80 rounded-xl lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (error || !data) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  const maxCity = Math.max(1, ...data.repartitionParVille.map((v) => v.count));

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Supervision
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Établissements, conformité documentaire et revenus de la plateforme.
          </p>
        </div>
        <Link to="/super-admin/verifications">
          <Button size="sm" variant="primary" className="h-9" icon={<ClipboardCheck className="h-4 w-4" />}>
            Vérifications ({data.dossiersEnAttente})
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Établissements actifs" value={String(data.etablissementsActifs)} />
        <StatCard
          label="Dossiers en attente"
          value={String(data.dossiersEnAttente)}
          highlight={data.dossiersEnAttente > 0}
        />
        <StatCard label="Revenus abonnements" value={formatFcfa(data.revenusAbonnementsFcfa)} />
        <StatCard label="Tickets ouverts" value={String(data.ticketsOuverts)} />
        <StatCard label="Utilisateurs totaux" value={String(data.totalUtilisateurs)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="overflow-hidden lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-[15px] font-semibold">Dernières demandes d’agrément</CardTitle>
              <CardDescription className="text-xs">Dossiers soumis à validation administrative</CardDescription>
            </div>
            <Link
              to="/super-admin/verifications"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Tout voir <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <div className="divide-y divide-border">
            {data.dernieresDemandes.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                Aucune demande récente.
              </p>
            ) : (
              data.dernieresDemandes.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/30 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-medium text-primary">{d.numeroDossier}</p>
                    <p className="truncate text-sm font-medium text-foreground">{d.cabinetNom}</p>
                    <p className="text-xs text-muted-foreground">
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
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="pb-4">
            <CardTitle className="text-[15px] font-semibold">Couverture territoriale</CardTitle>
            <CardDescription className="text-xs">Établissements enregistrés par ville</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.repartitionParVille.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Aucune donnée disponible.</p>
            ) : (
              data.repartitionParVille.map((v, idx) => {
                const width = Math.max(4, Math.round((v.count / maxCity) * 100));
                return (
                  <div key={v.ville} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground">{v.ville}</span>
                      <span className="shrink-0 font-mono text-xs font-medium text-foreground tabular-nums">
                        {v.count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${idx === 0 ? 'bg-primary' : 'bg-primary/45'}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <Card className="flex min-h-24 flex-col justify-between p-5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <p
        className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
          highlight ? 'text-amber-700 dark:text-amber-400' : 'text-foreground'
        }`}
      >
        {value}
      </p>
    </Card>
  );
}
