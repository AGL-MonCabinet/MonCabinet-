import { Bookmark as BookmarkIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ExternalLink, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr } from '../../lib/format';
import type { EstablishmentRow } from '../../types/api';
import { AbonnementStatusBadge, Badge, DossierStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function SuperAdminEstablishmentsPage() {
  const [rows, setRows] = useState<EstablishmentRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<EstablishmentRow[]>('/api/super-admin/establishments');
      setRows(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.nom.toLowerCase().includes(q) ||
      r.ville.toLowerCase().includes(q) ||
      r.commune.toLowerCase().includes(q) ||
      (r.numeroDossier ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Annuaire des Établissements ({rows.length})
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Cliniques, cabinets médicaux et centres partenaires hébergés sur MonCabinet.
        </p>
      </div>

      <div className="card-surface p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-light-text-muted dark:text-dark-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par nom d'établissement, ville, commune ou n° dossier..."
            className="w-full rounded-xl border border-light-border bg-light-surface py-2 pl-9 pr-3 text-sm dark:border-dark-border dark:bg-dark-surface"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-7 w-7" />}
          title="Aucun établissement"
          description="Aucun établissement ne correspond à votre recherche."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">Établissement</th>
                  <th className="px-4 py-3">Localisation</th>
                  <th className="px-4 py-3">Dossier</th>
                  <th className="px-4 py-3">Plan & Licence</th>
                  <th className="px-4 py-3 text-right">Volume</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {filtered.map((r) => (
                  <tr key={r.cabinetId} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3">
                      <p className="font-bold">{r.nom}</p>
                      <p className="text-xs text-light-text-muted dark:text-dark-text-muted">
                        {r.typeEtablissement} · {r.specialitePrincipale}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{r.commune}</p>
                      <p className="text-light-text-muted dark:text-dark-text-muted">{r.ville}</p>
                    </td>
                    <td className="px-4 py-3">
                      <DossierStatusBadge statut={r.dossierStatut} />
                      {r.numeroDossier && (
                        <p className="mt-0.5 font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted">{r.numeroDossier}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline"><BookmarkIcon data-icon="inline-start" />{r.planNom}</Badge>
                        <AbonnementStatusBadge statut={r.abonnementStatut} />
                      </div>
                      <p className="mt-0.5 text-[11px] text-light-text-muted dark:text-dark-text-muted">
                        Échéance {formatDateFr(r.dateEcheance)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      <p>{r.nombrePraticiens} prat.</p>
                      <p className="text-light-text-muted dark:text-dark-text-muted">{r.nombrePatients} pat.</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/super-admin/etablissements/${r.cabinetId}`}>
                        <Button size="sm" variant="secondary" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                          Détails
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
