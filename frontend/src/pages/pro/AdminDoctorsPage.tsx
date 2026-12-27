import { useEffect, useState } from 'react';
import { Plus, Stethoscope, UserCheck } from 'lucide-react';
import { BadgeCheck, Clock } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatFcfa } from '../../lib/format';
import type { PraticienPublic, StaffAccount } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function AdminDoctorsPage() {
  const [praticiens, setPraticiens] = useState<PraticienPublic[]>([]);
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    telephone: '+225 07 ',
    password: 'Medecin2026!',
    specialite: 'Médecine Générale',
    numeroOrdre: '',
    tarifConsultationFcfa: '15000',
    couleurAgenda: '#1B787B',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [prats, st] = await Promise.all([
        apiFetch<PraticienPublic[]>('/api/admin/praticiens'),
        apiFetch<StaffAccount[]>('/api/admin/staff'),
      ]);
      setPraticiens(prats);
      setStaff(st);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          nom: form.nom,
          prenom: form.prenom,
          email: form.email,
          telephone: form.telephone,
          password: form.password,
          roles: ['PRATICIEN'],
          specialite: form.specialite,
          numeroOrdre: form.numeroOrdre || null,
          tarifConsultationFcfa: Number(form.tarifConsultationFcfa) || 15000,
          couleurAgenda: form.couleurAgenda,
        }),
      });
      toast.success('Médecin ajouté', `Dr ${form.prenom} ${form.nom} a rejoint l'équipe médicale.`);
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error('Création échouée', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Corps Médical & Spécialités
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Praticiens autorisés, numéros d'ordre CNOMCI et honoraires de consultation.
          </p>
        </div>
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Ajouter un médecin
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : praticiens.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-7 w-7" />}
          title="Aucun praticien configuré"
          description="Ajoutez le premier médecin de l'établissement."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {praticiens.map((p) => {
            const account = staff.find((s) => s.praticienId === p.id);
            return (
              <div key={p.id} className="card-surface flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar id={account?.id ?? p.id} name={p.nomComplet} size="md" />
                      <div>
                        <h3 className="font-display text-base font-bold text-light-text-primary dark:text-dark-text-primary">
                          {p.nomComplet}
                        </h3>
                        <p className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                          {p.specialite}
                        </p>
                      </div>
                    </div>
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/40 shadow"
                      style={{ backgroundColor: p.couleurAgenda || '#1B787B' }}
                    />
                  </div>
                  <div className="mt-4 space-y-1.5 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    <p>
                      N° Ordre : <strong className="font-mono">{p.numeroOrdre ?? 'En cours'}</strong>
                    </p>
                    <p>
                      Consultation :{' '}
                      <strong className="font-mono text-light-text-primary dark:text-dark-text-primary">
                        {formatFcfa(p.tarifConsultationFcfa)}
                      </strong>
                    </p>
                    {account && <p className="text-light-text-muted dark:text-dark-text-muted">{account.email}</p>}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-light-border pt-3 dark:border-dark-border">
                  <Badge tone={account?.actif !== false ? 'success' : 'warning'}>
  {account?.actif !== false ? <BadgeCheck data-icon="inline-start" /> : <Clock data-icon="inline-start" />}
                    <UserCheck className="mr-1 h-3 w-3" /> {account?.actif !== false ? 'Actif' : 'Suspendu'}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nouveau praticien" size="lg">
        <form onSubmit={handleCreateDoctor} className="space-y-4">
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
              label="Email professionnel"
              type="email"
              required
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
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Spécialité"
              required
              value={form.specialite}
              onChange={(e) => setForm({ ...form, specialite: e.target.value })}
            />
            <Input
              label="N° Ordre"
              value={form.numeroOrdre}
              onChange={(e) => setForm({ ...form, numeroOrdre: e.target.value })}
            />
            <Input
              label="Tarif (FCFA)"
              type="number"
              min={0}
              value={form.tarifConsultationFcfa}
              onChange={(e) => setForm({ ...form, tarifConsultationFcfa: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Mot de passe initial"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-light-text-secondary dark:text-dark-text-secondary">Couleur agenda</label>
              <input
                type="color"
                value={form.couleurAgenda}
                onChange={(e) => setForm({ ...form, couleurAgenda: e.target.value })}
                className="h-10 w-full cursor-pointer rounded-xl border border-light-border bg-light-surface p-1 dark:border-dark-border"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Créer le compte médecin
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
