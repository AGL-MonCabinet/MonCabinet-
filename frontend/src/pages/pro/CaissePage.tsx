import { useEffect, useState } from 'react';
import { BadgeCheck, Unlock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CheckCircle2,
  Lock,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PaymentProviderIcon } from '../../components/ui/PaymentProviderIcon';
import { apiFetch, downloadPdf } from '../../lib/api';
import { formatDateTimeFr, formatFcfa, labelModePaiement, todayIso } from '../../lib/format';
import type { CaisseJourSummary } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';

export function CaissePage() {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayIso());
  const [summary, setSummary] = useState<CaisseJourSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (d = date) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CaisseJourSummary>(`/api/facturation/caisse/jour?date=${d}`);
      setSummary(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(date);
  }, [date]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Caisse du jour & Encaissements
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Ventilation par canal de paiement et statut de clôture quotidienne.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm dark:border-dark-border dark:bg-dark-surface"
          />
          <Button variant="primary" icon={<Wallet className="h-4 w-4" />} onClick={() => navigate('/pro/encaissement')}>
            Nouvel encaissement
          </Button>
          <Button variant="secondary" icon={<Lock className="h-4 w-4" />} onClick={() => navigate('/pro/cloture-caisse')}>
            Clôture caisse
          </Button>
        </div>
      </div>

      {loading && !summary ? (
        <Skeleton className="h-80 w-full" />
      ) : error || !summary ? (
        <ErrorState message={error ?? 'Caisse indisponible'} onRetry={() => void load()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card-surface p-5">
              <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary">Total encaissé ({date})</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-light-primary dark:text-dark-primary">
                {formatFcfa(summary.totalEncaisseFcfa)}
              </p>
              <p className="mt-1 text-xs text-light-text-muted dark:text-dark-text-muted">{summary.nombrePaiements} paiements</p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary">Espèces en tiroir</p>
              <p className="mt-2 font-mono text-2xl font-semibold">{formatFcfa(summary.totalEspecesFcfa)}</p>
              <p className="mt-1 text-xs text-light-text-muted dark:text-dark-text-muted">À vérifier lors de la clôture</p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary">Mobile Money (OM · Wave · MoMo)</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-foreground tabular-nums">
                {formatFcfa(
                  summary.totalOrangeMoneyFcfa + summary.totalWaveFcfa + summary.totalMtnMomoFcfa
                )}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-light-text-muted dark:text-dark-text-muted">
                <Smartphone className="h-3.5 w-3.5" /> Règlements instantanés
              </p>
            </div>
            <div className="card-surface p-5">
              <p className="text-xs font-medium text-light-text-secondary dark:text-dark-text-secondary">Statut de la journée</p>
              <div className="mt-2">
                {summary.journeeCloturee ? (
                  <Badge variant="success"><BadgeCheck data-icon="inline-start" />Clôturée & verrouillée</Badge>
                ) : (
                  <Badge variant="warning"><Unlock data-icon="inline-start" />Caisse ouverte</Badge>
                )}
              </div>
              <p className="mt-2 text-xs text-light-text-muted dark:text-dark-text-muted">
                {summary.facturesRestantesCount} factures en attente ({formatFcfa(summary.facturesRestantesMontantFcfa)})
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card-surface p-5">
              <h2 className="font-display text-base font-bold">Ventilation détaillée</h2>
              <div className="mt-4 space-y-3 text-sm">
                {[
                  { mode: 'ESPECES' as const, label: 'Espèces', val: summary.totalEspecesFcfa },
                  { mode: 'WAVE' as const, label: 'Wave', val: summary.totalWaveFcfa },
                  { mode: 'ORANGE_MONEY' as const, label: 'Orange Money', val: summary.totalOrangeMoneyFcfa },
                  { mode: 'MTN_MOMO' as const, label: 'MTN MoMo', val: summary.totalMtnMomoFcfa },
                  { mode: 'CARTE_BANCAIRE' as const, label: 'Carte bancaire', val: summary.totalCarteBancaireFcfa },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl bg-light-surface-2 px-3 py-2.5 dark:bg-dark-surface-2"
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      <PaymentProviderIcon mode={row.mode} size="md" /> {row.label}
                    </span>
                    <span className="font-mono font-bold">{formatFcfa(row.val)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface overflow-hidden lg:col-span-2">
              <div className="flex items-center justify-between border-b border-light-border px-5 py-4 dark:border-dark-border">
                <h2 className="font-display text-base font-bold">Mouvements du jour</h2>
                <Link
                  to="/pro/journal-caisse"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-light-primary hover:underline dark:text-dark-primary"
                >
                  Journal complet <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {summary.paiementsDuJour.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-light-text-muted dark:text-dark-text-muted">
                  <CheckCircle2 className="h-8 w-8 text-light-primary/40" />
                  <p className="mt-2">Aucun encaissement enregistré à cette date.</p>
                </div>
              ) : (
                <div className="divide-y divide-light-border dark:divide-dark-border">
                  {summary.paiementsDuJour.map((p) => (
                    <div key={p.id} className="flex items-center justify-between px-5 py-3 text-sm">
                      <div>
                        <p className="font-semibold">{p.patientNomComplet}</p>
                        <p className="text-xs text-light-text-muted dark:text-dark-text-muted">
                          <span className="font-mono">{p.numeroFacture}</span> · {labelModePaiement(p.modePaiement)}{' '}
                          · {formatDateTimeFr(p.datePaiement)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-light-primary dark:text-dark-primary">
                          {formatFcfa(p.montantFcfa)}
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            void downloadPdf(`/api/facturation/paiements/${p.id}/recu-pdf`, `recu-${p.id}.pdf`)
                          }
                        >
                          PDF
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
