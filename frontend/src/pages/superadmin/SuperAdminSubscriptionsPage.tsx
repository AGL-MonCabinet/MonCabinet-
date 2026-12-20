import { useEffect, useState } from 'react';
import { CreditCard, Edit3, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { SubscriptionPlan } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function SuperAdminSubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [form, setForm] = useState({
    nom: '',
    tarifMensuelFcfa: '0',
    tarifAnnuelFcfa: '0',
    maxPraticiens: '5',
    description: '',
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<SubscriptionPlan[]>('/api/super-admin/plans');
      setPlans(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEdit = (p: SubscriptionPlan) => {
    setEditing(p);
    setForm({
      nom: p.nom,
      tarifMensuelFcfa: String(p.tarifMensuelFcfa),
      tarifAnnuelFcfa: String(p.tarifAnnuelFcfa),
      maxPraticiens: String(p.maxPraticiens),
      description: p.description,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiFetch(`/api/super-admin/plans/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nom: form.nom,
          tarifMensuelFcfa: Number(form.tarifMensuelFcfa) || 0,
          tarifAnnuelFcfa: Number(form.tarifAnnuelFcfa) || 0,
          maxPraticiens: Number(form.maxPraticiens) || 1,
          description: form.description,
        }),
      });
      toast.success('Formule mise à jour', form.nom);
      setEditing(null);
      await load();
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
          Gestion des Abonnements & Offres SaaS
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Grille tarifaire officielle MonCabinet Côte d'Ivoire (Essentiel, Pro, Clinique).
        </p>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.id} className="card-surface flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase text-brand-violet">{plan.code}</span>
                  {plan.badgeLabel && <Badge tone="success">{plan.badgeLabel}</Badge>}
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold">{plan.nom}</h2>
                <p className="mt-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                  {plan.description}
                </p>

                <div className="mt-5 rounded-xl bg-light-surface-2 p-4 dark:bg-dark-surface-2">
                  <p className="font-mono text-2xl font-semibold text-light-primary dark:text-dark-primary">
                    {formatFcfa(plan.tarifMensuelFcfa)}{' '}
                    <span className="text-xs font-normal text-light-text-muted">/ mois</span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-light-text-muted">
                    Soit {formatFcfa(plan.tarifAnnuelFcfa)} / an
                  </p>
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-light-primary" /> Jusqu'à{' '}
                    <strong>{plan.maxPraticiens}</strong> praticiens
                  </p>
                  <p className="flex items-center gap-2">
                    <CreditCard className="h-3.5 w-3.5 text-brand-violet" />{' '}
                    <strong>{plan.activeEstablishmentsCount}</strong> établissements actifs
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                className="mt-6 w-full"
                icon={<Edit3 className="h-4 w-4" />}
                onClick={() => openEdit(plan)}
              >
                Modifier les tarifs
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Modifier ${editing?.nom ?? ''}`}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nom commercial" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Tarif mensuel (FCFA)"
              type="number"
              value={form.tarifMensuelFcfa}
              onChange={(e) => setForm({ ...form, tarifMensuelFcfa: e.target.value })}
            />
            <Input
              label="Tarif annuel (FCFA)"
              type="number"
              value={form.tarifAnnuelFcfa}
              onChange={(e) => setForm({ ...form, tarifAnnuelFcfa: e.target.value })}
            />
          </div>
          <Input
            label="Nombre max de praticiens"
            type="number"
            min={1}
            value={form.maxPraticiens}
            onChange={(e) => setForm({ ...form, maxPraticiens: e.target.value })}
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
