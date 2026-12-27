import { AlertCircle, AlertTriangle, BadgeCheck, Clock as ClockIcon } from 'lucide-react';
import { Spinner } from '../../components/ui/shadcn/spinner';
import { useEffect, useState } from 'react';
import { CheckCircle2, LifeBuoy } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateTimeFr } from '../../lib/format';
import type { SupportTicket } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function SuperAdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [target, setTarget] = useState<SupportTicket | null>(null);
  const [reponseAdmin, setReponseAdmin] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<SupportTicket[]>('/api/super-admin/tickets');
      setTickets(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !reponseAdmin.trim()) return;
    setSaving(true);
    try {
      const updated = await apiFetch<SupportTicket>(`/api/super-admin/tickets/${target.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ reponseAdmin }),
      });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      toast.success('Ticket résolu', `${updated.reference} clôturé.`);
      setTarget(null);
      setReponseAdmin('');
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Support & Réclamations Établissements
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Incidents techniques, assistance passerelle SMS et demandes prioritaires des cabinets.
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy className="h-7 w-7" />}
          title="Aucun ticket"
          description="Aucun incident ou réclamation enregistré."
        />
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="card-surface p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-medium text-primary">{t.reference}</span>
                    <Badge
                      variant={
                        t.priorite === 'URGENTE' ? 'destructive' : t.priorite === 'HAUTE' ? 'warning' : 'outline'
                      }
                    >
                      {t.priorite === 'URGENTE' ? (
                        <AlertCircle data-icon="inline-start" />
                      ) : t.priorite === 'HAUTE' ? (
                        <AlertTriangle data-icon="inline-start" />
                      ) : (
                        <ClockIcon data-icon="inline-start" />
                      )}
                      {t.priorite}
                    </Badge>
                    <Badge variant={t.statut === 'RESOLU' ? 'success' : 'info'}>
                      {t.statut === 'RESOLU' ? (
                        <BadgeCheck data-icon="inline-start" />
                      ) : (
                        <Spinner data-icon="inline-start" />
                      )}
                      {t.statut}
                    </Badge>
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold">{t.sujet}</h2>
                  <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    {t.etablissementNom} · {t.demandeurEmail ?? 'Contact établissement'} ·{' '}
                    {formatDateTimeFr(t.createdAt)}
                  </p>
                  {t.message && <p className="mt-2 text-xs">{t.message}</p>}
                  {t.reponseAdmin && (
                    <div className="mt-3 rounded-xl bg-brand-green/10 p-3 text-xs text-brand-green dark:text-brand-green-light">
                      <strong>Réponse Support :</strong> {t.reponseAdmin}
                    </div>
                  )}
                </div>

                {t.statut !== 'RESOLU' && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setTarget(t);
                      setReponseAdmin('');
                    }}
                  >
                    Résoudre
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Clôturer ${target?.reference ?? ''}`}
        subtitle={target?.sujet}
      >
        <form onSubmit={handleResolve} className="space-y-4">
          <Textarea
            label="Réponse transmise à l'établissement *"
            required
            rows={4}
            value={reponseAdmin}
            onChange={(e) => setReponseAdmin(e.target.value)}
            placeholder="Action effectuée et recommandations..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setTarget(null)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Marquer comme résolu
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
