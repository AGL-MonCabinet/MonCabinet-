import { BadgeCheck, Ban, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { KeyRound, Plus, Shield, UserPlus } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import type { Role, StaffAccount } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

const STAFF_ROLES: { value: Role; label: string }[] = [
  { value: 'RESPONSABLE', label: 'Administrateur Cabinet' },
  { value: 'PRATICIEN', label: 'Médecin / Praticien' },
  { value: 'SECRETAIRE', label: 'Secrétaire Médicale' },
  { value: 'CAISSIERE', label: 'Caissière / Facturation' },
];

export function PersonnelPage() {
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffAccount | null>(null);
  const [saving, setSaving] = useState(false);

  const [pwdTarget, setPwdTarget] = useState<StaffAccount | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '+225 07 ',
    password: 'Cabinet2026!',
    roles: ['SECRETAIRE'] as Role[],
    actif: true,
    specialite: '',
    tarifConsultationFcfa: '15000',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<StaffAccount[]>('/api/admin/staff');
      setStaff(list);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nom: '',
      prenom: '',
      email: '',
      telephone: '+225 07 ',
      password: 'Cabinet2026!',
      roles: ['SECRETAIRE'],
      actif: true,
      specialite: '',
      tarifConsultationFcfa: '15000',
    });
    setModalOpen(true);
  };

  const openEdit = (s: StaffAccount) => {
    setEditing(s);
    setForm({
      nom: s.nom,
      prenom: s.prenom,
      email: s.email,
      telephone: s.telephone,
      password: '',
      roles: s.roles,
      actif: s.actif,
      specialite: s.specialite ?? '',
      tarifConsultationFcfa: String(s.tarifConsultationFcfa ?? 15000),
    });
    setModalOpen(true);
  };

  const toggleRole = (r: Role) => {
    setForm((f) => {
      const exists = f.roles.includes(r);
      const next = exists ? f.roles.filter((x) => x !== r) : [...f.roles, r];
      return { ...f, roles: next.length > 0 ? next : [r] };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isDoc = form.roles.includes('PRATICIEN');
      if (editing) {
        await apiFetch(`/api/admin/staff/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            nom: form.nom,
            prenom: form.prenom,
            telephone: form.telephone,
            roles: form.roles,
            actif: form.actif,
            specialite: isDoc ? form.specialite || 'Médecine Générale' : null,
            tarifConsultationFcfa: isDoc ? Number(form.tarifConsultationFcfa) || 15000 : null,
          }),
        });
        toast.success('Compte mis à jour', `${form.prenom} ${form.nom}`);
      } else {
        await apiFetch('/api/admin/staff', {
          method: 'POST',
          body: JSON.stringify({
            nom: form.nom,
            prenom: form.prenom,
            email: form.email,
            telephone: form.telephone,
            password: form.password,
            roles: form.roles,
            specialite: isDoc ? form.specialite || 'Médecine Générale' : null,
            tarifConsultationFcfa: isDoc ? Number(form.tarifConsultationFcfa) || 15000 : null,
          }),
        });
        toast.success('Collaborateur créé', `${form.prenom} ${form.nom} peut désormais se connecter.`);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetPwd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdTarget || !newPassword.trim()) return;
    try {
      await apiFetch(`/api/admin/staff/${pwdTarget.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      toast.success('Mot de passe réinitialisé', pwdTarget.nomComplet);
      setPwdTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Personnel & Accès Équipe
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Comptes collaborateurs, rôles RBAC et réinitialisation d'accès.
          </p>
        </div>
        <Button variant="primary" icon={<UserPlus className="h-4 w-4" />} onClick={openCreate}>
          Ajouter un collaborateur
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:text-dark-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">Collaborateur</th>
                  <th className="px-4 py-3">Email & Tél</th>
                  <th className="px-4 py-3">Rôles attribués</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {staff.map((s) => (
                  <tr key={s.id} className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar id={s.id} name={s.nomComplet} size="sm" />
                        <div>
                          <p className="font-semibold">{s.nomComplet}</p>
                          {s.specialite && <p className="text-xs text-light-primary">{s.specialite}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{s.email}</p>
                      <p className="font-mono text-light-text-muted dark:text-dark-text-muted">{s.telephone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {s.roles.map((r) => (
                          <Badge key={r} variant={r === 'PRATICIEN' ? 'success' : r === 'RESPONSABLE' ? 'secondary' : 'outline'}>
  <ShieldCheck data-icon="inline-start" />
                            {r}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={s.actif ? 'success' : 'destructive'}>{s.actif ? <BadgeCheck data-icon="inline-start" /> : <Ban data-icon="inline-start" />}{s.actif ? 'Actif' : 'Désactivé'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => openEdit(s)}>
                          Modifier
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<KeyRound className="h-3.5 w-3.5" />}
                          onClick={() => setPwdTarget(s)}
                        >
                          Mot de passe
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier ${editing.nomComplet}` : 'Nouveau compte collaborateur'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Nom" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            <Input
              label="Prénoms"
              required
              value={form.prenom}
              onChange={(e) => setForm({ ...form, prenom: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              required
              disabled={Boolean(editing)}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Téléphone"
              required
              value={form.telephone}
              onChange={(e) => setForm({ ...form, telephone: e.target.value })}
            />
          </div>
          {!editing && (
            <Input
              label="Mot de passe initial"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          )}

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-light-text-muted dark:text-dark-text-muted">
              <Shield className="h-3.5 w-3.5" /> Rôles applicatifs
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {STAFF_ROLES.map((r) => (
                <label
                  key={r.value}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-light-border p-2.5 text-xs font-medium dark:border-dark-border"
                >
                  <input
                    type="checkbox"
                    checked={form.roles.includes(r.value)}
                    onChange={() => toggleRole(r.value)}
                  />
                  {r.label}
                </label>
              ))}
            </div>
          </div>

          {form.roles.includes('PRATICIEN') && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Spécialité médicale"
                value={form.specialite}
                onChange={(e) => setForm({ ...form, specialite: e.target.value })}
              />
              <Input
                label="Tarif consultation (FCFA)"
                type="number"
                value={form.tarifConsultationFcfa}
                onChange={(e) => setForm({ ...form, tarifConsultationFcfa: e.target.value })}
              />
            </div>
          )}

          {editing && (
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.actif}
                onChange={(e) => setForm({ ...form, actif: e.target.checked })}
              />
              Compte actif et autorisé à se connecter
            </label>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />} loading={saving}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(pwdTarget)}
        onClose={() => setPwdTarget(null)}
        title={`Réinitialiser mot de passe — ${pwdTarget?.nomComplet ?? ''}`}
      >
        <form onSubmit={handleResetPwd} className="space-y-4">
          <Input
            label="Nouveau mot de passe"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setPwdTarget(null)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary">
              Valider
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
