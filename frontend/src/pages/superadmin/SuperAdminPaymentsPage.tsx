import { BadgeCheck, Bookmark as BookmarkIcon, XCircle } from 'lucide-react';
import { Spinner } from '../../components/ui/shadcn/spinner';
import { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateTimeFr, formatFcfa } from '../../lib/format';
import type { PlatformPayment } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { PaymentProviderIcon } from '../../components/ui/PaymentProviderIcon';

export function SuperAdminPaymentsPage() {
  const [payments, setPayments] = useState<PlatformPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<PlatformPayment[]>('/api/super-admin/payments');
      setPayments(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const totalValidated = payments
    .filter((p) => p.statut === 'VALIDE')
    .reduce((acc, p) => acc + p.montantFcfa, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Encaissements Abonnements SaaS
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Flux de facturation des licences établissements (Wave Business, Virement, Orange Money).
          </p>
        </div>
        <div className="rounded-xl bg-light-primary/10 px-4 py-2 text-right dark:bg-dark-primary/15">
          <p className="text-[11px] uppercase text-light-text-muted dark:text-dark-text-muted">Revenus validés</p>
          <p className="font-mono text-lg font-semibold text-light-primary dark:text-dark-primary">
            {formatFcfa(totalValidated)}
          </p>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-7 w-7" />}
          title="Aucun paiement SaaS"
          description="Aucune transaction d'abonnement enregistrée."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">Référence</th>
                  <th className="px-4 py-3">Établissement</th>
                  <th className="px-4 py-3">Formule</th>
                  <th className="px-4 py-3">Moyen</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Montant</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-primary">{p.reference}</td>
                    <td className="px-4 py-3 font-semibold">{p.etablissementNom}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline"><BookmarkIcon data-icon="inline-start" />{p.planNom}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <PaymentProviderIcon mode={p.moyenPaiement} size="sm" />
                        <span>{p.moyenPaiement}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-light-text-muted dark:text-dark-text-muted">
                      {formatDateTimeFr(p.dateTransaction)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold">{formatFcfa(p.montantFcfa)}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          p.statut === 'VALIDE' ? 'success' : p.statut === 'EN_ATTENTE' ? 'warning' : 'destructive'
                        }
                      >
                        {p.statut === 'VALIDE' ? (
                          <BadgeCheck data-icon="inline-start" />
                        ) : p.statut === 'EN_ATTENTE' ? (
                          <Spinner data-icon="inline-start" />
                        ) : (
                          <XCircle data-icon="inline-start" />
                        )}
                        {p.statut}
                      </Badge>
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
