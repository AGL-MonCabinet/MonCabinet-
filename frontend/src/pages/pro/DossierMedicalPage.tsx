import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  Download,
  Edit3,
  FileText,
  FolderOpen,
  HeartPulse,
  Plus,
  ShieldCheck,
  Stethoscope,
  Thermometer,
  Weight,
} from 'lucide-react';
import { apiFetch, ApiClientError, downloadFile, downloadPdf } from '../../lib/api';
import { formatDateFr, formatDateTimeFr } from '../../lib/format';
import type { DossierMedicalDetail, Patient } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function DossierMedicalPage() {
  const { patientId: routePatientId } = useParams<{ patientId?: string }>();
  const navigate = useNavigate();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedId, setSelectedId] = useState<string>(routePatientId ?? '');
  const [dossier, setDossier] = useState<DossierMedicalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'consultations' | 'ordonnances' | 'documents' | 'audit'>('consultations');

  // Edit antecedents/allergies modal
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    groupeSanguin: '',
    allergies: '',
    antecedents: '',
    notesGenerales: '',
  });

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ content: Patient[] }>('/api/patients?size=100');
        setPatients(res.content);
        if (!routePatientId && res.content.length > 0) {
          setSelectedId(String(res.content[0].id));
        }
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, []);

  useEffect(() => {
    if (routePatientId) setSelectedId(routePatientId);
  }, [routePatientId]);

  const loadDossier = async (pid: string) => {
    if (!pid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DossierMedicalDetail>(`/api/medical/dossiers/patient/${pid}`);
      setDossier(res);
      setEditForm({
        groupeSanguin: res.groupeSanguin ?? '',
        allergies: res.allergies ?? '',
        antecedents: res.antecedents ?? '',
        notesGenerales: res.notesGenerales ?? '',
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedId) void loadDossier(selectedId);
  }, [selectedId]);

  const handleSaveTerrain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossier) return;
    setSaving(true);
    try {
      const updated = await apiFetch<DossierMedicalDetail>(
        `/api/medical/dossiers/patient/${dossier.patient.id}`,
        {
          method: 'PUT',
          body: JSON.stringify(editForm),
        }
      );
      setDossier(updated);
      setEditOpen(false);
      toast.success('Terrain médical mis à jour', 'Antécédents et allergies enregistrés.');
    } catch (err) {
      toast.error('Erreur', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const latestConsult = dossier?.consultations?.[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Patient Switcher & CTA */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
              Dossier Médical Électronique
            </h1>
            <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
              Accès réservé aux praticiens · Traçabilité Loi 2013-450 active
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              navigate(`/pro/dossiers/${e.target.value}`);
            }}
            className="min-w-[230px] rounded-xl border border-light-border bg-light-surface px-3 py-2 text-sm font-medium dark:border-dark-border dark:bg-dark-surface"
          >
            {patients.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nomComplet} ({p.telephone})
              </option>
            ))}
          </select>

          {dossier && (
            <>
              <Button variant="secondary" icon={<Edit3 className="h-4 w-4" />} onClick={() => setEditOpen(true)}>
                Antécédents
              </Button>
              <Button
                variant="primary"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => navigate(`/pro/nouvelle-consultation?patientId=${dossier.patient.id}`)}
              >
                Nouvelle consultation
              </Button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDossier(selectedId)} />
      ) : !dossier ? (
        <EmptyState
          title="Sélectionnez un patient"
          description="Choisissez un patient dans la liste ci-dessus pour ouvrir son dossier clinique."
        />
      ) : (
        <>
          {/* Patient Identity + Allergy Alert + Latest Vitals Strip */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="card-surface flex items-center gap-4 p-5">
              <Avatar name={dossier.patient.nomComplet} size="lg" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-lg font-bold text-light-text-primary dark:text-dark-text-primary">
                    {dossier.patient.nomComplet}
                  </h2>
                  {dossier.groupeSanguin && <Badge tone="danger">{dossier.groupeSanguin}</Badge>}
                </div>
                <p className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                  {dossier.patient.sexe ?? '—'} ·{' '}
                  {dossier.patient.dateNaissance ? formatDateFr(dossier.patient.dateNaissance) : 'Âge NC'}
                </p>
                <p className="mt-1 font-mono text-xs text-light-text-muted">
                  {dossier.patient.telephone} · {dossier.patient.assuranceNom ?? 'Sans assurance'}
                </p>
              </div>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-4 w-4" /> Allergies & Vigilances
              </div>
              <p className="mt-2 text-sm font-semibold text-light-text-primary dark:text-dark-text-primary">
                {dossier.allergies || 'Aucune allergie connue déclarée'}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                <strong>Antécédents :</strong> {dossier.antecedents || 'Aucun antécédent renseigné'}
              </p>
            </div>

            <div className="card-surface p-5">
              <p className="text-xs font-bold uppercase text-light-text-muted">
                Dernières constantes {latestConsult ? `(${formatDateFr(latestConsult.dateConsultation)})` : ''}
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-light-surface-2 p-2 dark:bg-dark-surface-2">
                  <Activity className="mx-auto h-3.5 w-3.5 text-light-primary" />
                  <p className="mt-1 font-mono text-xs font-bold">
                    {latestConsult?.tensionArterielle ?? '—'}
                  </p>
                  <p className="text-[10px] text-light-text-muted">TA</p>
                </div>
                <div className="rounded-xl bg-light-surface-2 p-2 dark:bg-dark-surface-2">
                  <HeartPulse className="mx-auto h-3.5 w-3.5 text-rose-500" />
                  <p className="mt-1 font-mono text-xs font-bold">
                    {latestConsult?.poulsBpm ? `${latestConsult.poulsBpm}` : '—'}
                  </p>
                  <p className="text-[10px] text-light-text-muted">BPM</p>
                </div>
                <div className="rounded-xl bg-light-surface-2 p-2 dark:bg-dark-surface-2">
                  <Thermometer className="mx-auto h-3.5 w-3.5 text-amber-500" />
                  <p className="mt-1 font-mono text-xs font-bold">
                    {latestConsult?.temperatureC ? `${latestConsult.temperatureC}°` : '—'}
                  </p>
                  <p className="text-[10px] text-light-text-muted">Temp</p>
                </div>
                <div className="rounded-xl bg-light-surface-2 p-2 dark:bg-dark-surface-2">
                  <Weight className="mx-auto h-3.5 w-3.5 text-brand-violet" />
                  <p className="mt-1 font-mono text-xs font-bold">
                    {latestConsult?.poidsKg ? `${latestConsult.poidsKg}kg` : '—'}
                  </p>
                  <p className="text-[10px] text-light-text-muted">Poids</p>
                </div>
              </div>
            </div>
          </div>

          {/* Clinical Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-light-border pb-2 dark:border-dark-border">
            {[
              { id: 'consultations', label: `Consultations (${dossier.consultations.length})`, icon: Stethoscope },
              { id: 'ordonnances', label: `Ordonnances (${dossier.ordonnances.length})`, icon: FileText },
              { id: 'documents', label: `Documents (${dossier.documents.length})`, icon: FolderOpen },
              { id: 'audit', label: `Journal d'accès (${dossier.accesAudit.length})`, icon: ShieldCheck },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    tab === t.id
                      ? 'bg-light-primary text-white shadow-sm dark:bg-dark-primary dark:text-dark-bg'
                      : 'bg-light-surface text-light-text-secondary hover:bg-light-surface-2 dark:bg-dark-surface dark:text-dark-text-secondary'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {tab === 'consultations' && (
            <div className="space-y-4">
              {dossier.consultations.length === 0 ? (
                <EmptyState
                  title="Aucune consultation enregistrée"
                  description="Démarrez la première consultation clinique de ce patient."
                  action={
                    <Button
                      variant="primary"
                      onClick={() => navigate(`/pro/nouvelle-consultation?patientId=${dossier.patient.id}`)}
                    >
                      Créer une consultation
                    </Button>
                  }
                />
              ) : (
                dossier.consultations.map((c) => (
                  <div key={c.id} className="card-surface p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                            {formatDateTimeFr(c.dateConsultation)}
                          </span>
                          {c.typeConsultation && <Badge tone="info">{c.typeConsultation}</Badge>}
                          <span className="text-xs text-light-text-muted">{c.praticienNomComplet}</span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-bold text-light-text-primary dark:text-dark-text-primary">
                          Motif : {c.motif}
                        </h3>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<ClipboardList className="h-3.5 w-3.5" />}
                        onClick={() =>
                          navigate(`/pro/ordonnances?patientId=${dossier.patient.id}&consultationId=${c.id}`)
                        }
                      >
                        Prescrire
                      </Button>
                    </div>

                    <div className="mt-3 grid gap-3 rounded-xl bg-light-surface-2/70 p-4 text-xs md:grid-cols-2 dark:bg-dark-surface-2/70">
                      <div>
                        <p className="font-bold text-light-text-muted">Anamnèse & Examen clinique</p>
                        <p className="mt-1 text-light-text-primary dark:text-dark-text-primary">
                          {c.observations || '—'}
                        </p>
                        {c.examenClinique && (
                          <p className="mt-1 text-light-text-secondary dark:text-dark-text-secondary">
                            Examen : {c.examenClinique}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-light-text-muted">Diagnostic & Conduite à tenir</p>
                        <p className="mt-1 font-semibold text-light-primary dark:text-dark-primary">
                          {c.diagnostic || 'En cours d’évaluation'}
                        </p>
                        {c.conduiteATenir && (
                          <p className="mt-1 text-light-text-secondary dark:text-dark-text-secondary">
                            CAT : {c.conduiteATenir}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'ordonnances' && (
            <div className="space-y-4">
              {dossier.ordonnances.map((o) => (
                <div key={o.id} className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-light-primary dark:text-dark-primary">
                        {o.numeroOrdonnance}
                      </span>
                      <Badge tone={o.signee ? 'success' : 'warning'}>
                        {o.signee ? 'Signée électroniquement' : 'Brouillon'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-semibold">
                      {formatDateFr(o.dateOrdonnance)} · {o.praticienNomComplet}
                    </p>
                    <p className="text-xs text-light-text-secondary">
                      {o.lignes.map((l) => l.medicament).join(', ')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Download className="h-3.5 w-3.5" />}
                      onClick={() =>
                        void downloadPdf(`/api/medical/ordonnances/${o.id}/pdf`, `${o.numeroOrdonnance}.pdf`)
                      }
                    >
                      PDF
                    </Button>
                  </div>
                </div>
              ))}
              {dossier.ordonnances.length === 0 && (
                <EmptyState title="Aucune ordonnance" description="Aucune prescription pour ce patient." />
              )}
            </div>
          )}

          {tab === 'documents' && (
            <div className="grid gap-4 md:grid-cols-2">
              {dossier.documents.map((d) => (
                <div key={d.id} className="card-surface p-4">
                  <div className="flex items-center justify-between">
                    <Badge tone="info">{d.categorie}</Badge>
                    <span className="font-mono text-xs text-light-text-muted">{formatDateFr(d.dateDocument)}</span>
                  </div>
                  <h3 className="mt-2 font-display text-sm font-bold">{d.titre}</h3>
                  <p className="text-xs text-light-text-secondary">{d.resume ?? d.nomFichier}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="truncate font-mono text-[11px] text-light-text-muted">
                      {d.nomFichier}{d.tailleLabel ? ` (${d.tailleLabel})` : ''}
                    </p>
                    {d.fichierDisponible && (
                      <button
                        type="button"
                        onClick={() => void downloadFile(`/api/medical/documents/${d.id}/download`, d.nomFichier)
                          .catch((err) => toast.error('Téléchargement impossible', err instanceof ApiClientError ? err.message : 'Erreur.'))}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-light-primary hover:bg-light-surface-2 dark:text-dark-primary dark:hover:bg-dark-surface-2"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Télécharger
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {dossier.documents.length === 0 && (
                <div className="md:col-span-2">
                  <EmptyState
                    title="Aucun document médical"
                    description="Ajoutez des résultats d'analyses ou d'imagerie depuis Documents médicaux."
                  />
                </div>
              )}
            </div>
          )}

          {tab === 'audit' && (
            <div className="card-surface divide-y divide-light-border dark:divide-dark-border">
              {dossier.accesAudit.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <span>
                    <strong>{a.utilisateurNom}</strong> ({a.utilisateurRoles}) — {a.action}
                    {a.details ? ` · ${a.details}` : ''}
                  </span>
                  <span className="font-mono text-light-text-muted">{formatDateTimeFr(a.dateAcces)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal: Edit Terrain Médical */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Antécédents, Allergies & Terrain"
        size="lg"
      >
        <form onSubmit={handleSaveTerrain} className="space-y-4">
          <Input
            label="Groupe sanguin (ex: O+, A-, AB+)"
            value={editForm.groupeSanguin}
            onChange={(e) => setEditForm({ ...editForm, groupeSanguin: e.target.value })}
          />
          <Textarea
            label="Allergies médicamenteuses ou alimentaires"
            rows={2}
            value={editForm.allergies}
            onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })}
          />
          <Textarea
            label="Antécédents médicaux, chirurgicaux & familiaux"
            rows={3}
            value={editForm.antecedents}
            onChange={(e) => setEditForm({ ...editForm, antecedents: e.target.value })}
          />
          <Textarea
            label="Notes cliniques générales"
            rows={2}
            value={editForm.notesGenerales}
            onChange={(e) => setEditForm({ ...editForm, notesGenerales: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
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
