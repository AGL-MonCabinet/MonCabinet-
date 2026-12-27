import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, Unlock } from 'lucide-react';
import { BadgeCheck } from 'lucide-react';
import { Spinner } from '../../components/ui/shadcn/spinner';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatDateTimeFr, formatFcfa, todayIso } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import type { CaisseJourSummary, ClotureJournee } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function CashierClosingPage() {
  const hasRole = useAuthStore((s) => s.hasRole);
  const isResponsable = hasRole('RESPONSABLE');

  const [date, setDate] = useState(todayIso());
  const [summary, setSummary] = useState<CaisseJourSummary | null>(null);
  const [clotures, setClotures] = useState<ClotureJournee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [especesComptees, setEspecesComptees] = useState('');
  const [notesCloture, setNotesCloture] = useState('');
  const [closing, setClosing] = useState(false);

  const [reopenTarget, setReopenTarget] = useState<ClotureJournee | null>(null);
  const [motifReouverture, setMotifReouverture] = useState('');
  const [reopening, setReopening] = useState(false);

  const load = async (d = date) => {
    setLoading(true);
    setError(null);
    try {
      const [sum, hist] = await Promise.all([
        apiFetch<CaisseJourSummary>(`/api/facturation/caisse/jour?date=${d}`),
        apiFetch<ClotureJournee[]>('/api/facturation/caisse/clotures'),
      ]);
      setSummary(sum);
      setClotures(hist);
      setEspecesComptees(String(sum.totalEspecesFcfa));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(date);
  }, [date]);

  const handleCloseDay = async (e: React.FormEvent) => {
    e.preventDefault();
    setClosing(true);
    try {
      await apiFetch(`/api/facturation/caisse/cloturer?date=${date}`, {
        method: 'POST',
        body: JSON.stringify({
          especesCompteesFcfa: especesComptees !== '' ? Number(especesComptees) : null,
          notesCloture: notesCloture.trim() || null,
        }),
      });
      toast.success('Journée clôturée', `La caisse du ${formatDateFr(date)} est verrouillée.`);
      setNotesCloture('');
      await load(date);
    } catch (err) {
      toast.error('Clôture impossible', (err as Error).message);
    } finally {
      setClosing(false);
    }
  };

  const handleReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenTarget || !motifReouverture.trim()) return;
    setReopening(true);
    try {
      await apiFetch(`/api/facturation/caisse/clotures/${reopenTarget.id}/reouvrir`, {
        method: 'POST',
        body: JSON.stringify({ motif: motifReouverture }),
      });
      toast.info('Caisse réouverte', 'Le motif de réouverture a été audité.');
      setReopenTarget(null);
      setMotifReouverture('');
      await load(date);
    } catch (err) {
      toast.error('Réouverture refusée', (err as Error).message);
    } finally {
      setReopening(false);
    }
  };

  if (loading && !summary) return <Skeleton className="h-80 w-full" />;
  if (error || !summary) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  const counted = Number(especesComptees) || 0;
  const variance = counted - summary.totalEspecesFcfa;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Clôture de caisse & Contrôle des écarts
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Rapprochement espèces comptées vs théoriques et verrouillage comptable quotidien.
          </p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm dark:border-dark-border dark:bg-dark-surface"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface space-y-5 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Arrêté du {formatDateFr(date)}</h2>
            {summary.journeeCloturee ? (
              <Badge variant="success"><BadgeCheck data-icon="inline-start" />Verrouillée</Badge>
            ) : (
              <Badge variant="warning"><Spinner data-icon="inline-start" />En cours</Badge>
            )}
          </div>

          <div className="space-y-2 rounded-xl bg-light-surface-2 p-4 text-sm dark:bg-dark-surface-2">
            <div className="flex justify-between">
              <span>Espèces théoriques</span>
              <span className="font-mono font-bold">{formatFcfa(summary.totalEspecesFcfa)}</span>
            </div>
            <div className="flex justify-between">
              <span>Wave</span>
              <span className="font-mono font-semibold">{formatFcfa(summary.totalWaveFcfa)}</span>
            </div>
            <div className="flex justify-between">
              <span>Orange Money</span>
              <span className="font-mono font-semibold">{formatFcfa(summary.totalOrangeMoneyFcfa)}</span>
            </div>
            <div className="flex justify-between">
              <span>MTN MoMo</span>
              <span className="font-mono font-semibold">{formatFcfa(summary.totalMtnMomoFcfa)}</span>
            </div>
            <div className="flex justify-between">
              <span>Carte bancaire</span>
              <span className="font-mono font-semibold">{formatFcfa(summary.totalCarteBancaireFcfa)}</span>
            </div>
            <div className="flex justify-between border-t border-light-border pt-2 text-base font-semibold dark:border-dark-border">
              <span>Total général théorique</span>
              <span className="font-mono text-light-primary dark:text-dark-primary">
                {formatFcfa(summary.totalEncaisseFcfa)}
              </span>
            </div>
          </div>

          {!summary.journeeCloturee ? (
            <form onSubmit={handleCloseDay} className="space-y-4">
              <Input
                label="Espèces physiques comptées en tiroir (FCFA)"
                type="number"
                min={0}
                value={especesComptees}
                onChange={(e) => setEspecesComptees(e.target.value)}
              />
              <div
                className={`flex items-center justify-between rounded-xl p-3 text-sm font-semibold ${
                  variance === 0
                    ? 'bg-brand-green/10 text-brand-green dark:text-brand-green-light'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  {variance === 0 ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  Écart de caisse constaté
                </span>
                <span className="font-mono">
                  {variance > 0 ? `+${formatFcfa(variance)}` : formatFcfa(variance)}
                </span>
              </div>
              <Textarea
                label="Observations de clôture (justification si écart)"
                rows={2}
                value={notesCloture}
                onChange={(e) => setNotesCloture(e.target.value)}
              />
              <Button type="submit" variant="primary" className="w-full" icon={<Lock className="h-4 w-4" />} loading={closing}>
                Clôturer et verrouiller la journée
              </Button>
            </form>
          ) : (
            <div className="rounded-xl border border-brand-green/30 bg-brand-green/10 p-4 text-xs text-brand-green dark:text-brand-green-light">
              <p className="font-bold">Journée clôturée par {summary.cloture?.clotureParNom}</p>
              <p className="mt-1">
                Espèces comptées :{' '}
                <strong className="font-mono">
                  {formatFcfa(summary.cloture?.especesCompteesFcfa ?? summary.totalEspecesFcfa)}
                </strong>{' '}
                · Écart : <strong className="font-mono">{formatFcfa(summary.cloture?.ecartFcfa ?? 0)}</strong>
              </p>
              {summary.cloture?.notesCloture && <p className="mt-1 italic">{summary.cloture.notesCloture}</p>}
            </div>
          )}
        </div>

        {/* History of Closings */}
        <div className="card-surface overflow-hidden">
          <div className="border-b border-light-border px-5 py-4 dark:border-dark-border">
            <h2 className="font-display text-base font-bold">Historique des clôtures ({clotures.length})</h2>
          </div>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {clotures.map((c) => (
              <div key={c.id} className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">{formatDateFr(c.dateCloture)}</span>
                    <Badge variant={c.verrouillee ? 'success' : 'warning'}>
  {c.verrouillee ? <BadgeCheck data-icon="inline-start" /> : <Spinner data-icon="inline-start" />}
                      {c.verrouillee ? 'Verrouillée' : 'Réouverte'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    Total : <strong className="font-mono">{formatFcfa(c.totalGeneralFcfa)}</strong> · Écart :{' '}
                    <strong className="font-mono">{formatFcfa(c.ecartFcfa)}</strong> · Par {c.clotureParNom}
                  </p>
                  {c.motifReouverture && (
                    <p className="text-[11px] text-amber-600">
                      Réouverte le {formatDateTimeFr(c.dateReouverture)} : {c.motifReouverture}
                    </p>
                  )}
                </div>
                {isResponsable && c.verrouillee && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Unlock className="h-3.5 w-3.5" />}
                    onClick={() => setReopenTarget(c)}
                  >
                    Réouvrir
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={Boolean(reopenTarget)} onClose={() => setReopenTarget(null)} title="Réouverture exceptionnelle">
        <form onSubmit={handleReopen} className="space-y-4">
          <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
            Action réservée au Responsable du cabinet et enregistrée dans le journal d'audit.
          </p>
          <Textarea
            label="Motif obligatoire *"
            required
            rows={3}
            value={motifReouverture}
            onChange={(e) => setMotifReouverture(e.target.value)}
            placeholder="Ex: Régularisation erreur de saisie référence Wave..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReopenTarget(null)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={reopening}>
              Confirmer la réouverture
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
