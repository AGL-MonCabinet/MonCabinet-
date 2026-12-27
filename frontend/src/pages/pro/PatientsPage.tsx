import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  BadgeCheck,
  Bookmark,
  Download,
  FileText,
  History,
  MessageSquare,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatDateTimeFr } from '../../lib/format';
import { useAuthStore } from '../../stores/authStore';
import type { Patient, PatientAdminDetail, Sexe } from '../../types/api';
import { Badge, RdvStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, EmptyState, ErrorState, Pagination } from '../../components/ui/DataFeedback';
import { Input, Select } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { Card } from '../../components/ui/shadcn/card';
import { Skeleton } from '../../components/ui/shadcn/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/shadcn/table';
import { toast } from '../../components/ui/Toast';

type SortKey = 'nom' | 'derniereVisite';
type SortDir = 'asc' | 'desc';

function exportPatientsCsv(rows: Patient[]) {
  const header = ['Nom complet', 'Sexe', 'Date de naissance', 'Téléphone', 'Email', 'Assurance', 'Numéro assuré', 'Dernière visite', 'Rappel SMS'];
  const escape = (val: string | null | undefined) => {
    const s = (val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const lines = [
    header.join(';'),
    ...rows.map((p) =>
      [
        escape(p.nomComplet),
        escape(p.sexe),
        escape(p.dateNaissance),
        escape(p.telephone),
        escape(p.email),
        escape(p.assuranceNom),
        escape(p.assuranceNumero),
        escape(p.derniereVisite),
        escape(p.rappelSmsActif ? 'Actif' : 'Inactif'),
      ].join(';')
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `patients-moncabinet-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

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

  const [sortKey, setSortKey] = useState<SortKey>('nom');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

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

  // Admin Detail Modal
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
      setSelectedIds([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(page, search, statutFilter);
  }, [page, statutFilter]);

  const sortedPatients = useMemo(() => {
    const copy = [...patients];
    copy.sort((a, b) => {
      if (sortKey === 'nom') {
        const cmp = a.nomComplet.localeCompare(b.nomComplet, 'fr');
        return sortDir === 'asc' ? cmp : -cmp;
      }
      const da = a.derniereVisite ? new Date(a.derniereVisite).getTime() : 0;
      const db = b.derniereVisite ? new Date(b.derniereVisite).getTime() : 0;
      return sortDir === 'asc' ? da - db : db - da;
    });
    return copy;
  }, [patients, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const allSelected = sortedPatients.length > 0 && selectedIds.length === sortedPatients.length;
  const toggleAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(sortedPatients.map((p) => p.id));
  };
  const toggleOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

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

  const selectedRows = sortedPatients.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6 animate-fade-in motion-reduce:animate-none">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Patients
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {totalElements} fiche{totalElements > 1 ? 's' : ''} administrative{totalElements > 1 ? 's' : ''} · Conforme Loi 2013-450
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {sortedPatients.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              className="h-9"
              icon={<Download className="h-4 w-4" />}
              onClick={() => {
                exportPatientsCsv(selectedRows.length > 0 ? selectedRows : sortedPatients);
                toast.success('Export CSV prêt', `${selectedRows.length > 0 ? selectedRows.length : sortedPatients.length} ligne(s) exportée(s).`);
              }}
            >
              Exporter CSV
            </Button>
          )}
          {canWrite && (
            <Button
              size="sm"
              variant="primary"
              className="h-9"
              icon={<UserPlus className="h-4 w-4" />}
              onClick={openCreate}
            >
              Nouveau patient
            </Button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            void load(0, search, statutFilter);
          }}
          className="flex flex-1 items-center gap-2 md:max-w-md"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher nom, téléphone, assurance..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" className="h-9">
            Filtrer
          </Button>
        </form>

        <div className="inline-flex h-9 items-center self-start rounded-lg bg-muted p-1 md:self-auto">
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
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                statutFilter === tab.value
                  ? 'bg-background text-foreground shadow-subtle'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/60 px-4 py-2.5 text-sm">
          <span className="font-medium text-foreground">
            {selectedIds.length} patient{selectedIds.length > 1 ? 's' : ''} sélectionné{selectedIds.length > 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => {
                exportPatientsCsv(selectedRows);
                toast.success('Sélection exportée', `${selectedRows.length} fiche(s) exportée(s).`);
              }}
            >
              Exporter la sélection
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<X className="h-3.5 w-3.5" />}
              onClick={() => setSelectedIds([])}
            >
              Effacer
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      {loading && patients.length === 0 ? (
        <Skeleton className="h-80 w-full rounded-xl" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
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
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10">
                  <input
                    type="checkbox"
                    aria-label="Tout sélectionner"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort('nom')}
                    className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Patient
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Assurance</TableHead>
                <TableHead>
                  <button
                    type="button"
                    onClick={() => toggleSort('derniereVisite')}
                    className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Dernière visite
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedPatients.map((p) => {
                const isSelected = selectedIds.includes(p.id);
                return (
                  <TableRow key={p.id} data-state={isSelected ? 'selected' : undefined}>
                    <TableCell>
                      <input
                        type="checkbox"
                        aria-label={`Sélectionner ${p.nomComplet}`}
                        checked={isSelected}
                        onChange={() => toggleOne(p.id)}
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar id={p.id} name={p.nomComplet} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{p.nomComplet}</p>
                          <p className="text-xs text-muted-foreground">
                            {p.sexe ?? '—'} · {p.dateNaissance ? formatDateFr(p.dateNaissance) : 'Âge NC'}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="flex items-center gap-1.5 font-mono text-xs text-foreground tabular-nums">
                        <Phone className="h-3 w-3 text-muted-foreground" /> {p.telephone}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{p.email ?? '—'}</p>
                    </TableCell>
                    <TableCell>
                      {p.assuranceNom ? (
                        <div>
                          <Badge variant="outline">
                            <Bookmark data-icon="inline-start" />
                            {p.assuranceNom}
                          </Badge>
                          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                            {p.assuranceNumero}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Aucune mutuelle</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {p.derniereVisite ? formatDateFr(p.derniereVisite) : 'Première visite'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.rappelSmsActif ? 'secondary' : 'outline'}>
                        {p.rappelSmsActif ? (
                          <BadgeCheck data-icon="inline-start" />
                        ) : (
                          <MessageSquare data-icon="inline-start" />
                        )}
                        {p.rappelSmsActif ? 'SMS actif' : 'Standard'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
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
                            Dossier
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="border-t border-border px-4 py-3">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </Card>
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
          <div className="flex flex-wrap gap-6 rounded-lg border border-border bg-muted/40 p-3 text-xs">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                className="accent-primary"
                checked={form.rappelSmsActif}
                onChange={(e) => setForm({ ...form, rappelSmsActif: e.target.checked })}
              />
              Rappels SMS automatiques activés
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                className="accent-primary"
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
            <div className="grid gap-4 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Coordonnées</p>
                <p className="mt-1 font-mono text-sm font-medium tabular-nums">{detail.patient.telephone}</p>
                <p className="text-xs text-muted-foreground">{detail.patient.email ?? 'Sans email'}</p>
                <p className="text-xs text-muted-foreground">{detail.patient.adresse ?? 'Adresse NC'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Couverture santé</p>
                <p className="mt-1 text-sm font-medium">{detail.patient.assuranceNom ?? 'Patient privé'}</p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  {detail.patient.assuranceNumero ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Conformité données</p>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-primary">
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
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <History className="h-3.5 w-3.5" /> Historique des rendez-vous ({detail.rendezVous.length})
              </h3>
              <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {detail.rendezVous.map((r) => (
                  <div key={r.id} className="flex items-center justify-between px-3 py-2 text-xs">
                    <div>
                      <span className="font-mono font-medium tabular-nums">{formatDateFr(r.dateRdv)}</span> ·{' '}
                      <span>{r.praticienNomComplet}</span> ·{' '}
                      <span className="text-muted-foreground">{r.motifLibelle}</span>
                    </div>
                    <RdvStatusBadge statut={r.statut} />
                  </div>
                ))}
                {detail.rendezVous.length === 0 && (
                  <p className="p-3 text-xs text-muted-foreground">Aucun rendez-vous enregistré.</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                Journal d’audit Loi 2013-450 ({detail.accesDossier.length})
              </h3>
              <div className="max-h-40 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {detail.accesDossier.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-3 py-2 text-[11px]">
                    <span>
                      <strong className="font-medium">{a.utilisateurNom}</strong> ({a.utilisateurRoles}) — {a.action}
                      {a.details ? ` · ${a.details}` : ''}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">{formatDateTimeFr(a.dateAcces)}</span>
                  </div>
                ))}
                {detail.accesDossier.length === 0 && (
                  <p className="p-3 text-xs text-muted-foreground">Aucun accès audité pour l’instant.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
