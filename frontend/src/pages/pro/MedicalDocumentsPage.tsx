import { useEffect, useState } from 'react';
import { Download, FileImage, FileText, FolderOpen, Plus, UploadCloud } from 'lucide-react';
import { apiFetch, ApiClientError, downloadFile } from '../../lib/api';
import { formatDateFr, todayIso } from '../../lib/format';
import type { CategorieDocumentMedical, DocumentMedical, Patient } from '../../types/api';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export function MedicalDocumentsPage() {
  const [docs, setDocs] = useState<DocumentMedical[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [category, setCategory] = useState<CategorieDocumentMedical | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    patientId: '',
    titre: '',
    categorie: 'BIOLOGIE' as CategorieDocumentMedical,
    fichier: null as File | null,
    resume: '',
    dateDocument: todayIso(),
  });

  const load = async (cat = category) => {
    setLoading(true);
    setError(null);
    try {
      const qs = cat !== 'ALL' ? `?categorie=${cat}` : '';
      const [docsRes, patsRes] = await Promise.all([
        apiFetch<DocumentMedical[]>(`/api/medical/documents${qs}`),
        apiFetch<{ content: Patient[] }>('/api/patients?size=100'),
      ]);
      setDocs(docsRes);
      setPatients(patsRes.content);
      if (!form.patientId && patsRes.content.length > 0) {
        setForm((f) => ({ ...f, patientId: String(patsRes.content[0].id) }));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(category);
  }, [category]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId || !form.titre.trim()) {
      toast.error('Champs requis', 'Indiquez un patient et le titre du document.');
      return;
    }
    if (!form.fichier) {
      toast.error('Fichier requis', 'Joignez le fichier du document (PDF, PNG, JPEG ou WEBP, 10 Mo max).');
      return;
    }
    setSaving(true);
    try {
      const body = new FormData();
      body.append('request', new Blob([JSON.stringify({
        patientId: Number(form.patientId),
        titre: form.titre.trim(),
        categorie: form.categorie,
        resume: form.resume || null,
        dateDocument: form.dateDocument,
      })], { type: 'application/json' }));
      body.append('fichier', form.fichier);
      await apiFetch('/api/medical/documents/upload', { method: 'POST', body });
      toast.success('Document ajouté', `${form.titre} a été archivé au dossier du patient.`);
      setModalOpen(false);
      setForm((f) => ({ ...f, titre: '', fichier: null, resume: '' }));
      await load();
    } catch (err) {
      toast.error('Enregistrement échoué', err instanceof ApiClientError ? err.message : (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (doc: DocumentMedical) => {
    try {
      await downloadFile(`/api/medical/documents/${doc.id}/download`, doc.nomFichier);
    } catch (err) {
      toast.error('Téléchargement impossible', err instanceof ApiClientError ? err.message : (err as Error).message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-light-border bg-light-surface p-5 dark:border-dark-border dark:bg-dark-surface sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold text-light-text-primary dark:text-dark-text-primary">
            Documents Médicaux & Résultats
          </h1>
          <p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">
            Centralisation des bilans biologiques, imageries et certificats médicaux.
          </p>
        </div>
        <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Ajouter un document
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'BIOLOGIE', 'IMAGERIE', 'CERTIFICAT', 'AUTRE'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              category === cat
                ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-bg'
                : 'bg-light-surface text-light-text-secondary hover:bg-light-surface-2 dark:bg-dark-surface dark:text-dark-text-secondary'
            }`}
          >
            {cat === 'ALL' ? 'Toutes catégories' : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : docs.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-7 w-7" />}
          title="Aucun document archivé"
          description="Ajoutez le premier examen biologique, radio ou certificat médical."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => (
            <div key={doc.id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone={doc.categorie === 'IMAGERIE' ? 'violet' : doc.categorie === 'BIOLOGIE' ? 'info' : 'success'}>
                    {doc.categorie}
                  </Badge>
                  <span className="font-mono text-xs text-light-text-muted">{formatDateFr(doc.dateDocument)}</span>
                </div>
                <div className="mt-3 flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light-surface-2 text-light-primary dark:bg-dark-surface-2 dark:text-dark-primary">
                    {doc.categorie === 'IMAGERIE' ? <FileImage className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-light-text-primary dark:text-dark-text-primary">
                      {doc.titre}
                    </h3>
                    <p className="text-xs font-medium text-light-primary dark:text-dark-primary">
                      {doc.patientNomComplet}
                    </p>
                  </div>
                </div>
                {doc.resume && (
                  <p className="mt-3 text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    {doc.resume}
                  </p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-light-border pt-3 text-[11px] text-light-text-muted dark:border-dark-border">
                <span className="truncate font-mono">
                  {doc.nomFichier}{doc.tailleLabel ? ` · ${doc.tailleLabel}` : ''}
                </span>
                {doc.fichierDisponible && (
                  <button
                    type="button"
                    onClick={() => void handleDownload(doc)}
                    aria-label={`Télécharger ${doc.titre}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-semibold text-light-primary hover:bg-light-surface-2 dark:text-dark-primary dark:hover:bg-dark-surface-2"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Télécharger
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Archiver un document médical">
        <form onSubmit={handleCreate} className="space-y-4">
          <Select label="Patient" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
            {patients.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.nomComplet}
              </option>
            ))}
          </Select>
          <Input
            label="Intitulé du document *"
            placeholder="Ex: NFS + Glycémie à jeun, Radiographie thoracique..."
            value={form.titre}
            onChange={(e) => setForm({ ...form, titre: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Catégorie"
              value={form.categorie}
              onChange={(e) => setForm({ ...form, categorie: e.target.value as CategorieDocumentMedical })}
            >
              <option value="BIOLOGIE">Biologie</option>
              <option value="IMAGERIE">Imagerie</option>
              <option value="CERTIFICAT">Certificat</option>
              <option value="AUTRE">Autre</option>
            </Select>
            <Input
              label="Date de l'examen"
              type="date"
              value={form.dateDocument}
              onChange={(e) => setForm({ ...form, dateDocument: e.target.value })}
            />
          </div>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-light-text-secondary dark:text-dark-text-secondary">
            Fichier du document *
            <input
              type="file"
              required
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              onChange={(e) => setForm({ ...form, fichier: e.target.files?.[0] || null })}
              className="rounded-xl border border-light-border bg-light-surface px-3 py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-light-primary file:px-3 file:py-1.5 file:text-white dark:border-dark-border dark:bg-dark-surface"
            />
            <span className="font-normal text-light-text-muted">
              {form.fichier ? `${form.fichier.name} · ${(form.fichier.size / 1024).toFixed(0)} Ko` : 'PDF, PNG, JPEG ou WEBP · 10 Mo maximum'}
            </span>
          </label>
          <Textarea
            label="Résumé / Interprétation clinique"
            rows={2}
            value={form.resume}
            onChange={(e) => setForm({ ...form, resume: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" icon={<UploadCloud className="h-4 w-4" />} loading={saving}>
              Archiver
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
