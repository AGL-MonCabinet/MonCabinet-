import { Bookmark as BookmarkIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Download, Receipt, Search } from 'lucide-react';
import { apiFetch, downloadPdf } from '../../lib/api';
import { formatDateTimeFr, formatFcfa, labelModePaiement } from '../../lib/format';
import type { ModePaiement, Paiement } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function CashierJournalPage() {
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<ModePaiement | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<Paiement[]>('/api/facturation/paiements');
      setPaiements(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = paiements.filter((p) => {
    if (mode !== 'ALL' && p.modePaiement !== mode) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.patientNomComplet.toLowerCase().includes(q) ||
      p.numeroFacture.toLowerCase().includes(q) ||
      (p.referenceTransaction ?? '').toLowerCase().includes(q)
    );
  });

  const totalFiltered = filtered.reduce((acc, p) => acc + p.montantFcfa, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Journal des paiements & Transactions
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Historique immuable de tous les encaissements du cabinet.
          </p>
        </div>
        <div className="rounded-xl bg-light-primary/10 px-4 py-2 text-right dark:bg-dark-primary/15">
          <p className="text-[11px] uppercase text-light-text-muted dark:text-dark-text-muted">Total affiché</p>
          <p className="font-mono text-lg font-semibold text-light-primary dark:text-dark-primary">
            {formatFcfa(totalFiltered)}
          </p>
        </div>
      </div>

      <div className="card-surface flex flex-col justify-between gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-light-text-muted dark:text-dark-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par patient, n° facture ou référence..."
            className="w-full rounded-xl border border-light-border bg-light-surface py-2 pl-9 pr-3 text-sm dark:border-dark-border dark:bg-dark-surface"
          />
        </div>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as ModePaiement | 'ALL')}
          className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm dark:border-dark-border dark:bg-dark-surface"
        >
          <option value="ALL">Tous les modes</option>
          <option value="WAVE">Wave</option>
          <option value="ORANGE_MONEY">Orange Money</option>
          <option value="MTN_MOMO">MTN MoMo</option>
          <option value="ESPECES">Espèces</option>
          <option value="CARTE_BANCAIRE">Carte bancaire</option>
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-7 w-7" />}
          title="Aucun paiement"
          description="Aucune transaction enregistrée pour ces critères."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">Date & Heure</th>
                  <th className="px-4 py-3">Facture</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Canal</th>
                  <th className="px-4 py-3">Référence</th>
                  <th className="px-4 py-3 text-right">Montant</th>
                  <th className="px-4 py-3 text-right">Reçu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3 font-mono text-xs">{formatDateTimeFr(p.datePaiement)}</td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                      {p.numeroFacture}
                    </td>
                    <td className="px-4 py-3 font-semibold">{p.patientNomComplet}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline"><BookmarkIcon data-icon="inline-start" />{labelModePaiement(p.modePaiement)}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-light-text-muted dark:text-dark-text-muted">
                      {p.referenceTransaction ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold">
                      {formatFcfa(p.montantFcfa)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Download className="h-3.5 w-3.5" />}
                        onClick={() =>
                          void downloadPdf(`/api/facturation/paiements/${p.id}/recu-pdf`, `recu-${p.id}.pdf`)
                        }
                      >
                        PDF
                      </Button>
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
