import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, CheckCircle2, Download, FileText, History, ShieldAlert, Upload } from 'lucide-react';
import { apiFetch, ApiClientError, downloadFile } from '../../lib/api';
import { formatDateTimeFr } from '../../lib/format';
import type { CabinetDossierDetail, StatutDossierCabinet } from '../../types/api';
import { Badge, DossierStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/DataFeedback';
import { Select, Textarea } from '../../components/ui/FormControls';
import { toast } from '../../components/ui/Toast';
import { EstablishmentMapProfileEditor } from '../../components/superadmin/EstablishmentMapProfileEditor';

export function SuperAdminEstablishmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [dossier, setDossier] = useState<CabinetDossierDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statut, setStatut] = useState<StatutDossierCabinet>('APPROUVE');
  const [motif, setMotif] = useState('');
  const [saving, setSaving] = useState(false);
  const [docBusyId, setDocBusyId] = useState<number | null>(null);
  const [replacementDocId, setReplacementDocId] = useState<number | null>(null);
  const [replacementReason, setReplacementReason] = useState('');

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CabinetDossierDetail>(`/api/super-admin/establishments/${id}/dossier`);
      setDossier(res);
      setStatut(res.statut === 'SOUMIS' ? 'APPROUVE' : res.statut);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossier) return;
    setSaving(true);
    try {
      const updated = await apiFetch<CabinetDossierDetail>(
        `/api/super-admin/verifications/${dossier.id}/decision`,
        {
          method: 'POST',
          body: JSON.stringify({ statut, motif: motif.trim() || null }),
        }
      );
      setDossier(updated);
      setMotif('');
      toast.success('Décision enregistrée', `Statut passé à ${updated.statut}`);
    } catch (err) {
      toast.error('Décision impossible', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDocumentDecision = async (documentId: number, decision: 'VALIDE' | 'A_REMPLACER', commentaire?: string) => {
    if (!dossier) return;
    setDocBusyId(documentId);
    try {
      const updated = await apiFetch<CabinetDossierDetail>(
        `/api/super-admin/documents/${documentId}/decision`,
        {
          method: 'PATCH',
          body: JSON.stringify({ statut: decision, commentaire: commentaire ?? null }),
        }
      );
      setDossier(updated);
      setReplacementDocId(null);
      setReplacementReason('');
      toast.success('Décision pièce enregistrée', decision === 'VALIDE' ? 'Pièce validée.' : 'Remplacement demandé.');
    } catch (err) {
      toast.error('Décision impossible', err instanceof ApiClientError ? err.message : (err as Error).message);
    } finally {
      setDocBusyId(null);
    }
  };

  const handleDocumentReplace = async (documentId: number, file: File) => {
    if (!dossier) return;
    setDocBusyId(documentId);
    try {
      const body = new FormData();
      body.append('fichier', file);
      const updated = await apiFetch<CabinetDossierDetail>(
        `/api/super-admin/documents/${documentId}/replace`,
        { method: 'POST', body }
      );
      setDossier(updated);
      toast.success('Pièce remplacée', `${file.name} a été transmis au cabinet.`);
    } catch (err) {
      toast.error('Remplacement impossible', err instanceof ApiClientError ? err.message : (err as Error).message);
    } finally {
      setDocBusyId(null);
    }
  };

  const handleDocumentDownload = async (documentId: number, filename: string) => {
    try {
      await downloadFile(`/api/super-admin/documents/${documentId}/download`, filename);
    } catch (err) {
      toast.error('Téléchargement impossible', err instanceof ApiClientError ? err.message : (err as Error).message);
    }
  };

  if (loading && !dossier) return <Skeleton className="h-96 w-full" />;
  if (error || !dossier) return <ErrorState message={error ?? 'Introuvable'} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/super-admin/etablissements">
            <Button size="sm" variant="secondary" icon={<ArrowLeft className="h-4 w-4" />}>
              Retour
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-semibold">{dossier.cabinetNom}</h1>
              <DossierStatusBadge statut={dossier.statut} />
            </div>
            <p className="font-mono text-xs text-light-text-muted">
              Dossier {dossier.numeroDossier} · Slug /{dossier.cabinetSlug}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Identification & Legal Info */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card-surface p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <Building2 className="h-4 w-4 text-light-primary" /> Identification & Promoteur ({dossier.typePromoteur})
            </h2>
            <div className="grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-light-text-muted">Type & Spécialité</p>
                <p className="mt-1 font-semibold">
                  {dossier.typeEtablissement} · {dossier.specialitePrincipale}
                </p>
              </div>
              <div>
                <p className="text-light-text-muted">Localisation</p>
                <p className="mt-1 font-semibold">
                  {dossier.adresse}, {dossier.commune}, {dossier.ville}
                </p>
              </div>
              <div>
                <p className="text-light-text-muted">Contact professionnel</p>
                <p className="mt-1 font-mono">{dossier.telephonePro}</p>
                <p className="text-light-text-secondary">{dossier.emailPro}</p>
              </div>
              <div>
                <p className="text-light-text-muted">Responsable médico-légal</p>
                <p className="mt-1 font-semibold">{dossier.responsableMedicoLegal ?? 'Non renseigné'}</p>
              </div>
              {dossier.typePromoteur === 'MORALE' ? (
                <>
                  <div>
                    <p className="text-light-text-muted">Raison sociale & Forme</p>
                    <p className="mt-1 font-semibold">
                      {dossier.raisonSociale} ({dossier.formeJuridique})
                    </p>
                  </div>
                  <div>
                    <p className="text-light-text-muted">RCCM / DFE</p>
                    <p className="mt-1 font-mono">
                      {dossier.numeroRccm ?? '—'} · {dossier.numeroDfe ?? '—'}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-light-text-muted">Promoteur personne physique</p>
                    <p className="mt-1 font-semibold">{dossier.promoteurNom}</p>
                  </div>
                  <div>
                    <p className="text-light-text-muted">CNI / Passeport</p>
                    <p className="mt-1 font-mono">{dossier.promoteurCni ?? '—'}</p>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <FileText className="h-4 w-4 text-brand-violet" /> Pièces justificatives ({dossier.documents.length})
            </h2>
            <div className="space-y-3">
              {dossier.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-border p-3.5 text-xs dark:border-dark-border"
                >
                  <div className="min-w-[220px] flex-1">
                    <p className="font-bold">{doc.libelle}</p>
                    <p className="font-mono text-light-text-muted">
                      {doc.nomFichier ?? 'Aucun fichier'} {doc.tailleLabel ? `(${doc.tailleLabel})` : ''}
                    </p>
                    {doc.commentaire && <p className="mt-1 text-amber-600">{doc.commentaire}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        doc.statut === 'VALIDE'
                          ? 'success'
                          : doc.statut === 'A_REMPLACER'
                            ? 'danger'
                            : 'info'
                      }
                    >
                      {doc.statut}
                    </Badge>
                    {doc.fichierDisponible && (
                      <button
                        type="button"
                        disabled={docBusyId === doc.id}
                        onClick={() => void handleDocumentDownload(doc.id, doc.nomFichier || `${doc.codeType}.pdf`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-light-border px-2.5 py-1.5 font-semibold hover:bg-light-surface-2 dark:border-dark-border disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Voir
                      </button>
                    )}
                    {doc.statut !== 'VALIDE' && (
                      <button
                        type="button"
                        disabled={docBusyId === doc.id || !doc.fichierDisponible}
                        onClick={() => void handleDocumentDecision(doc.id, 'VALIDE')}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white disabled:opacity-50"
                      >
                        Valider
                      </button>
                    )}
                    {doc.statut !== 'A_REMPLACER' && (
                      <button
                        type="button"
                        disabled={docBusyId === doc.id}
                        onClick={() => {
                          setReplacementDocId(replacementDocId === doc.id ? null : doc.id);
                          setReplacementReason('');
                        }}
                        className="rounded-lg border border-amber-500 px-2.5 py-1.5 font-semibold text-amber-700 dark:text-amber-400 disabled:opacity-50"
                      >
                        Demander remplacement
                      </button>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-light-border px-2.5 py-1.5 font-semibold dark:border-dark-border">
                      <Upload className="h-3.5 w-3.5" />
                      {docBusyId === doc.id ? 'Envoi...' : 'Remplacer le fichier'}
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={docBusyId === doc.id}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void handleDocumentReplace(doc.id, file);
                        }}
                      />
                    </label>
                  </div>
                  {replacementDocId === doc.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (replacementReason.trim()) void handleDocumentDecision(doc.id, 'A_REMPLACER', replacementReason);
                      }}
                      className="w-full flex flex-wrap items-center gap-2 border-t border-light-border pt-2.5 dark:border-dark-border"
                    >
                      <input
                        type="text"
                        required
                        value={replacementReason}
                        onChange={(e) => setReplacementReason(e.target.value)}
                        placeholder="Motif du remplacement demandé"
                        className="flex-1 min-w-[180px] rounded-lg border border-light-border bg-light-surface px-3 py-1.5 dark:border-dark-border dark:bg-dark-surface"
                      />
                      <button
                        type="submit"
                        disabled={docBusyId === doc.id}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                      >
                        Envoyer la demande
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>

          <EstablishmentMapProfileEditor
            cabinetId={dossier.cabinetId}
            address={dossier.adresse}
            commune={dossier.commune}
            city={dossier.ville}
            dossierStatus={dossier.statut}
          />

          <div className="card-surface p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <History className="h-4 w-4 text-light-primary" /> Historique d'instruction
            </h2>
            <div className="space-y-3">
              {dossier.history.map((h) => (
                <div key={h.id} className="flex items-start justify-between gap-2 border-b border-light-border pb-2.5 text-xs last:border-0 dark:border-dark-border">
                  <div>
                    <p className="font-bold">{h.evenement}</p>
                    <p className="text-light-text-secondary">
                      Par {h.auteur} {h.details ? `· ${h.details}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-light-text-muted">
                    {formatDateTimeFr(h.dateEvenement)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Regulatory Decision Panel */}
        <div>
          <form onSubmit={handleDecision} className="card-surface sticky top-20 space-y-4 p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <ShieldAlert className="h-4 w-4 text-brand-violet" /> Décision réglementaire
            </h2>
            <Select
              label="Nouveau statut du dossier"
              value={statut}
              onChange={(e) => setStatut(e.target.value as StatutDossierCabinet)}
            >
              <option value="EN_VERIFICATION">En vérification</option>
              <option value="COMPLEMENT_DEMANDE">Complément demandé</option>
              <option value="DOCUMENTS_MANQUANTS">Documents manquants</option>
              <option value="APPROUVE">Approuver & Activer</option>
              <option value="REJETE">Rejeter</option>
              <option value="SUSPENDU">Suspendre</option>
            </Select>
            <Textarea
              label="Motif / Message au promoteur"
              rows={4}
              placeholder="Précisez la pièce manquante ou le motif d'agrément..."
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
            />
            <Button type="submit" variant="primary" className="w-full" icon={<CheckCircle2 className="h-4 w-4" />} loading={saving}>
              Valider la décision
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
