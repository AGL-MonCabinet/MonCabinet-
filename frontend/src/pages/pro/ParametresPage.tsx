import { useEffect, useState } from 'react';
import { Building2, CreditCard, MessageSquare, Save } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatDateTimeFr, formatFcfa } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import type { AbonnementDetail, CabinetSummary, SmsLogItem } from '../../types/api';
import { AvatarPicker } from '../../components/ui/AvatarPicker';
import { AbonnementStatusBadge, SmsStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Select } from '../../components/ui/FormControls';
import { toast } from '../../components/ui/Toast';

export function ParametresPage() {
  const user = useAuthStore((s) => s.user);
  const hasRole = useAuthStore((s) => s.hasRole);
  const isResponsable = hasRole('RESPONSABLE');

  const [cabinet, setCabinet] = useState<CabinetSummary | null>(null);
  const [abonnement, setAbonnement] = useState<AbonnementDetail | null>(null);
  const [smsLogs, setSmsLogs] = useState<SmsLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    nom: '',
    slogan: '',
    adresse: '',
    commune: '',
    telephone: '',
    email: '',
    horaires: '',
  });
  const [renewForm, setRenewForm] = useState({ dureeMois: '12', montantFcfa: '350000', reference: '' });
  const [renewing, setRenewing] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const cab = await apiFetch<CabinetSummary>('/api/admin/cabinet');
      setCabinet(cab);
      setForm({
        nom: cab.nom,
        slogan: cab.slogan,
        adresse: cab.adresse,
        commune: cab.commune,
        telephone: cab.telephone,
        email: cab.email,
        horaires: cab.horaires,
      });
      if (isResponsable) {
        const [ab, sms] = await Promise.all([
          apiFetch<AbonnementDetail>('/api/admin/abonnement'),
          apiFetch<SmsLogItem[]>('/api/admin/sms-logs'),
        ]);
        setAbonnement(ab);
        setSmsLogs(sms);
        setRenewForm((f) => ({ ...f, montantFcfa: String(ab.tarifAnnuelFcfa) }));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveCabinet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/cabinet', {
        method: 'PUT',
        body: JSON.stringify({ ...form, logoUrl: cabinet?.logoUrl ?? null }),
      });
      toast.success('Paramètres enregistrés', 'Les informations du cabinet ont été mises à jour.');
      await load();
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    setRenewing(true);
    try {
      await apiFetch('/api/admin/abonnement/renouveler', {
        method: 'POST',
        body: JSON.stringify({
          dureeMois: Number(renewForm.dureeMois) || 12,
          montantFcfa: Number(renewForm.montantFcfa) || 0,
          reference: renewForm.reference || null,
        }),
      });
      toast.success('Abonnement renouvelé', 'Votre licence MonCabinet a été prolongée.');
      await load();
    } catch (err) {
      toast.error('Renouvellement impossible', (err as Error).message);
    } finally {
      setRenewing(false);
    }
  };

  if (loading && !cabinet) return <Skeleton className="h-80 w-full" />;
  if (error || !cabinet) return <ErrorState message={error ?? 'Erreur'} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface">
        <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
          Paramètres du Cabinet & Abonnement
        </h1>
        <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
          Identité de l’établissement, licence SaaS et journal des envois SMS.
        </p>
      </div>

      {user && (
        <AvatarPicker
          userId={user.id}
          userName={user.nomComplet}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Cabinet Profile */}
        <form onSubmit={saveCabinet} className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2 border-b border-light-border pb-3 dark:border-dark-border">
            <Building2 className="h-4 w-4 text-light-primary" />
            <h2 className="font-display text-base font-bold">Identité & Coordonnées</h2>
          </div>
          <Input
            label="Nom du cabinet"
            disabled={!isResponsable}
            value={form.nom}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
          />
          <Input
            label="Slogan / Accroche portail"
            disabled={!isResponsable}
            value={form.slogan}
            onChange={(e) => setForm({ ...form, slogan: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Adresse"
              disabled={!isResponsable}
              value={form.adresse}
              onChange={(e) => setForm({ ...form, adresse: e.target.value })}
            />
            <Input
              label="Commune / Quartier"
              disabled={!isResponsable}
              value={form.commune}
              onChange={(e) => setForm({ ...form, commune: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Téléphone"
              disabled={!isResponsable}
              value={form.telephone}
              onChange={(e) => setForm({ ...form, telephone: e.target.value })}
            />
            <Input
              label="Email"
              disabled={!isResponsable}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <Input
            label="Horaires d'ouverture"
            disabled={!isResponsable}
            value={form.horaires}
            onChange={(e) => setForm({ ...form, horaires: e.target.value })}
          />
          {isResponsable && (
            <div className="flex justify-end">
              <Button type="submit" variant="primary" icon={<Save className="h-4 w-4" />} loading={saving}>
                Enregistrer
              </Button>
            </div>
          )}
        </form>

        {/* Subscription */}
        {abonnement && (
          <div className="card-surface space-y-5 p-6">
            <div className="flex items-center justify-between border-b border-light-border pb-3 dark:border-dark-border">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                <h2 className="font-display text-base font-bold">Abonnement MonCabinet</h2>
              </div>
              <AbonnementStatusBadge statut={abonnement.statut} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-light-surface-2 p-4 text-xs dark:bg-dark-surface-2">
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">Échéance</p>
                <p className="mt-1 font-mono text-sm font-bold">{formatDateFr(abonnement.dateEcheance)}</p>
              </div>
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">Jours restants</p>
                <p className="mt-1 font-mono text-sm font-bold text-light-primary dark:text-dark-primary">
                  {abonnement.joursRestants} jours
                </p>
              </div>
            </div>

            <form onSubmit={handleRenew} className="space-y-3">
              <p className="text-xs font-bold uppercase text-light-text-muted dark:text-dark-text-muted">Renouveler / Prolonger</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Durée"
                  value={renewForm.dureeMois}
                  onChange={(e) => setRenewForm({ ...renewForm, dureeMois: e.target.value })}
                >
                  <option value="1">1 mois</option>
                  <option value="6">6 mois</option>
                  <option value="12">12 mois</option>
                </Select>
                <Input
                  label="Montant (FCFA)"
                  type="number"
                  value={renewForm.montantFcfa}
                  onChange={(e) => setRenewForm({ ...renewForm, montantFcfa: e.target.value })}
                />
              </div>
              <Input
                label="Référence Wave / Virement"
                placeholder="Ex: SUB-2026-881"
                value={renewForm.reference}
                onChange={(e) => setRenewForm({ ...renewForm, reference: e.target.value })}
              />
              <Button type="submit" variant="secondary" className="w-full" loading={renewing}>
                Enregistrer un renouvellement ({formatFcfa(Number(renewForm.montantFcfa) || 0)})
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* SMS Logs */}
      {isResponsable && (
        <div className="card-surface overflow-hidden">
          <div className="flex items-center gap-2 border-b border-light-border px-5 py-4 dark:border-dark-border">
            <MessageSquare className="h-4 w-4 text-light-primary" />
            <h2 className="font-display text-base font-bold">Journal des notifications SMS ({smsLogs.length})</h2>
          </div>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {smsLogs.slice(0, 10).map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
                <div>
                  <p className="font-semibold">
                    {s.destinataireNom ?? 'Patient'} ·{' '}
                    <span className="font-mono text-light-text-muted dark:text-dark-text-muted">{s.destinataireTelephone}</span>
                  </p>
                  <p className="text-light-text-secondary dark:text-dark-text-secondary">{s.contenu}</p>
                </div>
                <div className="flex items-center gap-2">
                  <SmsStatusBadge statut={s.statut} />
                  <span className="font-mono text-light-text-muted dark:text-dark-text-muted">{formatDateTimeFr(s.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
