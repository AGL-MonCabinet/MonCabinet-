import { useEffect, useState } from 'react';
import { BadgeCheck, Bookmark, Check, CreditCard, Edit3, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { SubscriptionPlan } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

const INCLUDED_FEATURES = [
  "Jusqu'à 5 praticiens",
  'Patients illimités',
  'Agenda, disponibilités et suivi des rendez-vous',
  'Dossiers patients et historique des consultations',
  'Facturation, caisse et suivi des paiements',
  'Rappels SMS inclus',
];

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

  const officialPlan = plans.find((p) => p.code === 'ESSENTIEL') ?? plans[0] ?? null;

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
      toast.success('Tarifs mis à jour', form.nom);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const yearlySavingPct =
    officialPlan && officialPlan.tarifMensuelFcfa > 0
      ? Math.max(
          0,
          Math.round((1 - officialPlan.tarifAnnuelFcfa / (officialPlan.tarifMensuelFcfa * 12)) * 1000) / 10
        )
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Gestion des Abonnements &amp; Tarifs
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Offre officielle unique MonCabinet Côte d&apos;Ivoire — 30 jours d&apos;essai gratuit, facturation mensuelle ou annuelle.
          </p>
        </div>
        {officialPlan && (
          <Button
            variant="secondary"
            icon={<Edit3 className="h-4 w-4" />}
            onClick={() => openEdit(officialPlan)}
          >
            Modifier les tarifs
          </Button>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !officialPlan ? (
        <ErrorState message="Aucune formule tarifaire configurée." onRetry={() => void load()} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Monthly Billing */}
          <div className="card-surface flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-primary">{officialPlan.code}</span>
                <Badge variant="outline">
                  <Bookmark data-icon="inline-start" />
                  Flexible
                </Badge>
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold">Abonnement mensuel</h2>
              <p className="mt-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                Pour répartir votre budget mois après mois, après les 30 jours d&apos;essai.
              </p>

              <div className="mt-5 rounded-xl bg-light-surface-2 p-4 dark:bg-dark-surface-2">
                <p className="font-mono text-2xl font-semibold text-light-primary dark:text-dark-primary">
                  {formatFcfa(officialPlan.tarifMensuelFcfa)}{' '}
                  <span className="text-xs font-normal text-light-text-muted dark:text-dark-text-muted">/ mois</span>
                </p>
                <p className="mt-1 font-mono text-xs text-light-text-muted dark:text-dark-text-muted">
                  Soit {formatFcfa(officialPlan.tarifMensuelFcfa * 12)} / an
                </p>
              </div>

              <ul className="mt-5 space-y-2 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                {INCLUDED_FEATURES.map((feature, idx) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-light-primary dark:text-dark-primary" />
                    <span>{idx === 0 ? `Jusqu'à ${officialPlan.maxPraticiens} praticiens` : feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-light-border pt-4 text-xs dark:border-dark-border">
              <span className="flex items-center gap-1.5 text-light-text-muted dark:text-dark-text-muted">
                <Users className="h-3.5 w-3.5 text-light-primary" />
                Max <strong>{officialPlan.maxPraticiens}</strong> praticiens
              </span>
              <span className="flex items-center gap-1.5 text-light-text-muted dark:text-dark-text-muted">
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                <strong>{officialPlan.activeEstablishmentsCount}</strong> établissements actifs
              </span>
            </div>
          </div>

          {/* Annual Billing */}
          <div className="card-surface flex flex-col justify-between p-6 ring-1 ring-primary/40">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-primary">{officialPlan.code}</span>
                <div className="flex items-center gap-1.5">
                  {yearlySavingPct > 0 && (
                    <Badge variant="success" className="font-mono">
                      -{String(yearlySavingPct).replace('.', ',')}%
                    </Badge>
                  )}
                  <Badge variant="secondary">
                    <BadgeCheck data-icon="inline-start" />
                    Recommandé
                  </Badge>
                </div>
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold">Abonnement annuel</h2>
              <p className="mt-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                Pour régler votre abonnement en une fois pour l&apos;année, après les 30 jours d&apos;essai.
              </p>

              <div className="mt-5 rounded-xl bg-light-surface-2 p-4 dark:bg-dark-surface-2">
                <p className="font-mono text-2xl font-semibold text-light-primary dark:text-dark-primary">
                  {formatFcfa(officialPlan.tarifAnnuelFcfa)}{' '}
                  <span className="text-xs font-normal text-light-text-muted dark:text-dark-text-muted">/ an</span>
                </p>
                <p className="mt-1 font-mono text-xs text-light-text-muted dark:text-dark-text-muted">
                  Équivaut à {formatFcfa(Math.round(officialPlan.tarifAnnuelFcfa / 12))} / mois
                </p>
              </div>

              <ul className="mt-5 space-y-2 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                {INCLUDED_FEATURES.map((feature, idx) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-light-primary dark:text-dark-primary" />
                    <span>{idx === 0 ? `Jusqu'à ${officialPlan.maxPraticiens} praticiens` : feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-light-border pt-4 text-xs dark:border-dark-border">
              <span className="flex items-center gap-1.5 text-light-text-muted dark:text-dark-text-muted">
                <Users className="h-3.5 w-3.5 text-light-primary" />
                Max <strong>{officialPlan.maxPraticiens}</strong> praticiens
              </span>
              <span className="flex items-center gap-1.5 text-light-text-muted dark:text-dark-text-muted">
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                <strong>{officialPlan.activeEstablishmentsCount}</strong> établissements actifs
              </span>
            </div>
          </div>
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
