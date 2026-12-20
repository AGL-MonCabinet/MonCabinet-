import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  History,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatDateTimeFr } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import type { Patient, PatientAdminDetail, Sexe } from '../../types/api';
import { Badge, RdvStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, EmptyState, ErrorState, Pagination, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Select } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function PatientsPage() {
  const hasRole = useAuthStore((s) => s.hasRole);
  const navigate = useNavigate();

  const canWrite = hasRole('SECRETAIRE') || hasRole('RESPONSABLE');
  const isDoctor = hasRole('PRATICIEN');

  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(0);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    telephone: '+225 07 ',
    email: '',
    dateNaissance: '',
    sexe: 'F' as Sexe,
    adresse: '',
    assuranceNom: '',
    assuranceNumero: '',
    rappelSmsActif: true,
    consentementDonnees: true,
  });

  // Admin Detail Sheet
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<PatientAdminDetail | null>(null);

  const load = async (p = page, q = search, st = statutFilter) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(p),
        size: '12',
      });
      if (q.trim()) qs.set('search', q.trim());
      if (st) qs.set('statut', st);
      const res = await apiFetch<{
        content: Patient[];
        totalPages: number;
        totalElements: number;
      }>(`/api/patients?${qs.toString()}`);
      setPatients(res.content);
      setTotalPages(Math.max(1, res.totalPages));
      setTotalElements(res.totalElements);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(page, search, statutFilter);
  }, [page, statutFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nom: '',
      prenom: '',
      telephone: '+225 07 ',
      email: '',
      dateNaissance: '',
      sexe: 'F',
      adresse: '',
      assuranceNom: '',
      assuranceNumero: '',
      rappelSmsActif: true,
      consentementDonnees: true,
    });
    setFormOpen(true);
  };

  const openEdit = (p: Patient) => {
    setEditing(p);
    setForm({
      nom: p.nom,
      prenom: p.prenom,
      telephone: p.telephone,
      email: p.email ?? '',
      dateNaissance: p.dateNaissance ?? '',
      sexe: p.sexe ?? 'F',
      adresse: p.adresse ?? '',
      assuranceNom: p.assuranceNom ?? '',
      assuranceNumero: p.assuranceNumero ?? '',
      rappelSmsActif: p.rappelSmsActif,
      consentementDonnees: p.consentementDonnees,
    });
    setFormOpen(true);
  };

  const openDetail = async (patientId: number) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await apiFetch<PatientAdminDetail>(`/api/patients/${patientId}`);
      setDetail(res);
    } catch (e) {
      toast.error('Chargement impossible', (e as Error).message);
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        email: form.email || null,
        dateNaissance: form.dateNaissance || null,
        adresse: form.adresse || null,
        assuranceNom: form.assuranceNom || null,
        assuranceNumero: form.assuranceNumero || null,
      };
      if (editing) {
        await apiFetch(`/api/patients/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Fiche patient mise à jour', `${form.prenom} ${form.nom}`);
      } else {
        await apiFetch('/api/patients', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Patient enregistré', `${form.prenom} ${form.nom} a été ajouté.`);
      }
      setFormOpen(false);
      await load(0, search, statutFilter);
    } catch (err) {
      toast.error('Enregistrement échoué', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Répertoire Patients
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            {totalElements} fiches administratives indexées · Conforme Loi 2013-450.
          </p>
        </div>
        {canWrite && (
          <Button variant="primary" icon={<UserPlus className="h-4 w-4" />} onClick={openCreate}>
            Nouveau patient
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="card-surface flex flex-col justify-between gap-3 p-4 md:flex-row md:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            void load(0, search, statutFilter);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-light-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, téléphone ou assurance..."
              className="w-full rounded-xl border border-light-border bg-light-surface py-2 pl-9 pr-3 text-sm dark:border-dark-border dark:bg-dark-surface"
            />
          </div>
          <Button type="submit" variant="secondary">
            Filtrer
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: '', label: 'Tous' },
            { value: 'ACTIF', label: 'Actifs' },
            { value: 'NOUVEAU', label: 'Nouveaux' },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setStatutFilter(tab.value);
                setPage(0);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                statutFilter === tab.value
                  ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-bg'
                  : 'bg-light-surface-2 text-light-text-secondary hover:text-light-text-primary dark:bg-dark-surface-2 dark:text-dark-text-secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading && patients.length === 0 ? (
        <Skeleton className="h-72 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="Aucun patient trouvé"
          description="Aucun dossier administratif ne correspond à votre recherche."
          action={
            canWrite ? (
              <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Créer une fiche patient
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-light-border bg-light-surface-2/70 text-xs uppercase text-light-text-muted dark:border-dark-border dark:bg-dark-surface-2/70">
                <tr>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Assurance</th>
                  <th className="px-4 py-3">Dernière visite</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-border dark:divide-dark-border">
                {patients.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-light-surface-2/40 dark:hover:bg-dark-surface-2/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.nomComplet} size="sm" />
                        <div>
                          <p className="font-semibold text-light-text-primary dark:text-dark-text-primary">
                            {p.nomComplet}
                          </p>
                          <p className="text-xs text-light-text-muted">
                            {p.sexe ?? '—'} · {p.dateNaissance ? formatDateFr(p.dateNaissance) : 'Âge NC'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="flex items-center gap-1.5 font-mono text-xs text-light-text-primary dark:text-dark-text-primary">
                        <Phone className="h-3 w-3 text-light-primary" /> {p.telephone}
                      </p>
                      <p className="text-xs text-light-text-muted">{p.email ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      {p.assuranceNom ? (
                        <div>
                          <Badge tone="violet">{p.assuranceNom}</Badge>
                          <p className="mt-0.5 font-mono text-[11px] text-light-text-muted">
                            {p.assuranceNumero}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-light-text-muted">Aucune mutuelle</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                      {p.derniereVisite ? formatDateFr(p.derniereVisite) : 'Première visite'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={p.rappelSmsActif ? 'success' : 'neutral'}>
                        {p.rappelSmsActif ? 'SMS Actif' : 'Standard'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {!hasRole('CAISSIERE') || canWrite || isDoctor ? (
                          <Button size="sm" variant="secondary" onClick={() => void openDetail(p.id)}>
                            Fiche
                          </Button>
                        ) : null}
                        {canWrite && (
                          <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>
                            Modifier
                          </Button>
                        )}
                        {isDoctor && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<FileText className="h-3.5 w-3.5" />}
                            onClick={() => navigate(`/pro/dossiers/${p.id}`)}
                          >
                            Dossier médical
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-light-border p-4 dark:border-dark-border">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Modal: Create/Edit Patient */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Modifier ${editing.nomComplet}` : 'Nouvelle fiche patient'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Nom"
              required
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
            />
            <Input
              label="Prénoms"
              required
              value={form.prenom}
              onChange={(e) => setForm({ ...form, prenom: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Téléphone mobile"
              required
              value={form.telephone}
              onChange={(e) => setForm({ ...form, telephone: e.target.value })}
            />
            <Input
              label="Email (optionnel)"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Date de naissance"
              type="date"
              value={form.dateNaissance}
              onChange={(e) => setForm({ ...form, dateNaissance: e.target.value })}
            />
            <Select
              label="Sexe"
              value={form.sexe}
              onChange={(e) => setForm({ ...form, sexe: e.target.value as Sexe })}
            >
              <option value="F">Féminin</option>
              <option value="M">Masculin</option>
              <option value="AUTRE">Autre</option>
            </Select>
            <Input
              label="Adresse / Quartier"
              value={form.adresse}
              onChange={(e) => setForm({ ...form, adresse: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Mutuelle / Assurance (MUGEF-CI, AXA...)"
              value={form.assuranceNom}
              onChange={(e) => setForm({ ...form, assuranceNom: e.target.value })}
            />
            <Input
              label="Numéro d'assuré"
              value={form.assuranceNumero}
              onChange={(e) => setForm({ ...form, assuranceNumero: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-6 rounded-xl bg-light-surface-2 p-3 text-xs dark:bg-dark-surface-2">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.rappelSmsActif}
                onChange={(e) => setForm({ ...form, rappelSmsActif: e.target.checked })}
              />
              Rappels SMS automatiques activés
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={form.consentementDonnees}
                onChange={(e) => setForm({ ...form, consentementDonnees: e.target.checked })}
              />
              Consentement Loi 2013-450 signé
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Patient Administrative Detail (Loi 2013-450) */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail ? detail.patient.nomComplet : 'Fiche administrative patient'}
        subtitle="Vue administrative — Secret médical strictement cloisonné"
        size="xl"
      >
        {detailLoading || !detail ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="space-y-5">
            <div className="grid gap-4 rounded-xl bg-light-surface-2 p-4 sm:grid-cols-3 dark:bg-dark-surface-2">
              <div>
                <p className="text-[11px] uppercase text-light-text-muted">Coordonnées</p>
                <p className="mt-1 font-mono text-sm font-semibold">{detail.patient.telephone}</p>
                <p className="text-xs text-light-text-secondary">{detail.patient.email ?? 'Sans email'}</p>
                <p className="text-xs text-light-text-secondary">{detail.patient.adresse ?? 'Adresse NC'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-light-text-muted">Couverture santé</p>
                <p className="mt-1 text-sm font-semibold">{detail.patient.assuranceNom ?? 'Patient privé'}</p>
                <p className="font-mono text-xs text-light-text-secondary">
                  {detail.patient.assuranceNumero ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-light-text-muted">Conformité données</p>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-light-primary dark:text-dark-primary">
                  <ShieldCheck className="h-4 w-4" />
                  {detail.patient.consentementDonnees ? 'Consentement recueilli' : 'Consentement en attente'}
                </div>
                {isDoctor && (
                  <Button
                    size="sm"
                    variant="primary"
                    className="mt-2"
                    onClick={() => {
                      setDetailOpen(false);
                      navigate(`/pro/dossiers/${detail.patient.id}`);
                    }}
                  >
                    Ouvrir dossier médical
                  </Button>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-light-text-muted">
                <History className="h-3.5 w-3.5" /> Historique des rendez-vous ({detail.rendezVous.length})
              </h3>
              <div className="max-h-48 divide-y divide-light-border overflow-y-auto rounded-xl border border-light-border dark:divide-dark-border dark:border-dark-border">
                {detail.rendezVous.map((r) => (
                  <div key={r.id} className="flex items-center justify-between px-3 py-2 text-xs">
                    <div>
                      <span className="font-mono font-semibold">{formatDateFr(r.dateRdv)}</span> ·{' '}
                      <span>{r.praticienNomComplet}</span> ·{' '}
                      <span className="text-light-text-secondary">{r.motifLibelle}</span>
                    </div>
                    <RdvStatusBadge statut={r.statut} />
                  </div>
                ))}
                {detail.rendezVous.length === 0 && (
                  <p className="p-3 text-xs text-light-text-muted">Aucun rendez-vous enregistré.</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase text-light-text-muted">
                Journal d'audit Loi 2013-450 ({detail.accesDossier.length})
              </h3>
              <div className="max-h-40 divide-y divide-light-border overflow-y-auto rounded-xl border border-light-border dark:divide-dark-border dark:border-dark-border">
                {detail.accesDossier.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-3 py-2 text-[11px]">
                    <span>
                      <strong>{a.utilisateurNom}</strong> ({a.utilisateurRoles}) — {a.action}
                      {a.details ? ` · ${a.details}` : ''}
                    </span>
                    <span className="font-mono text-light-text-muted">{formatDateTimeFr(a.dateAcces)}</span>
                  </div>
                ))}
                {detail.accesDossier.length === 0 && (
                  <p className="p-3 text-xs text-light-text-muted">Aucun accès audité pour l'instant.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
