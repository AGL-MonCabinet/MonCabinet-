import { AlertTriangle, BadgeCheck } from 'lucide-react';
import { Spinner } from '../../components/ui/shadcn/spinner';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, CheckCircle2, Download, FileText, History, ShieldAlert } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../../lib/api';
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
  const [reviewingDocId, setReviewingDocId] = useState<number | null>(null);
  const [rejectDocId, setRejectDocId] = useState<number | null>(null);
  const [rejectComment, setRejectComment] = useState('');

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

  const handleReviewDocument = async (
    docId: number,
    nextStatut: 'VALIDE' | 'A_REMPLACER',
    commentaire?: string
  ) => {
    if (!dossier) return;
    setReviewingDocId(docId);
    try {
      const updated = await apiFetch<CabinetDossierDetail>(
        `/api/super-admin/verifications/${dossier.id}/documents/${docId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            statut: nextStatut,
            commentaire: commentaire?.trim() || null,
          }),
        }
      );
      setDossier(updated);
      setRejectDocId(null);
      setRejectComment('');
      toast.success(
        nextStatut === 'VALIDE' ? 'Pièce validée' : 'Remplacement demandé',
        nextStatut === 'VALIDE'
          ? 'La pièce a été marquée comme conforme.'
          : 'Le promoteur pourra déposer une nouvelle version.'
      );
    } catch (err) {
      toast.error('Action impossible', (err as Error).message);
    } finally {
      setReviewingDocId(null);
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
            <p className="font-mono text-xs text-light-text-muted dark:text-dark-text-muted">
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
                <p className="text-light-text-muted dark:text-dark-text-muted">Type & Spécialité</p>
                <p className="mt-1 font-semibold">
                  {dossier.typeEtablissement} · {dossier.specialitePrincipale}
                </p>
              </div>
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">Localisation</p>
                <p className="mt-1 font-semibold">
                  {dossier.adresse}, {dossier.commune}, {dossier.ville}
                </p>
              </div>
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">Contact professionnel</p>
                <p className="mt-1 font-mono">{dossier.telephonePro}</p>
                <p className="text-light-text-secondary dark:text-dark-text-secondary">{dossier.emailPro}</p>
              </div>
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">Responsable médico-légal</p>
                <p className="mt-1 font-semibold">{dossier.responsableMedicoLegal ?? 'Non renseigné'}</p>
              </div>
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">Horaires &amp; Création</p>
                <p className="mt-1 font-semibold">{dossier.horaires ?? '—'}</p>
                {dossier.dateCreationEtablissement && (
                  <p className="text-light-text-secondary dark:text-dark-text-secondary">
                    Créé le {dossier.dateCreationEtablissement}
                  </p>
                )}
              </div>
              <div>
                <p className="text-light-text-muted dark:text-dark-text-muted">N° Ordre / CGU</p>
                <p className="mt-1 font-mono">{dossier.numeroOrdre ?? 'Non renseigné'}</p>
                <p className="text-light-text-secondary dark:text-dark-text-secondary">
                  CGU : {dossier.cguAcceptees ? 'Acceptées' : 'Non renseigné'}
                </p>
              </div>
              {dossier.typePromoteur === 'MORALE' ? (
                <>
                  <div>
                    <p className="text-light-text-muted dark:text-dark-text-muted">Raison sociale & Forme</p>
                    <p className="mt-1 font-semibold">
                      {dossier.raisonSociale} ({dossier.formeJuridique})
                    </p>
                  </div>
                  <div>
                    <p className="text-light-text-muted dark:text-dark-text-muted">RCCM / DFE</p>
                    <p className="mt-1 font-mono">
                      {dossier.numeroRccm ?? '—'} · {dossier.numeroDfe ?? '—'}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-light-text-muted dark:text-dark-text-muted">Promoteur personne physique</p>
                    <p className="mt-1 font-semibold">{dossier.promoteurNom}</p>
                  </div>
                  <div>
                    <p className="text-light-text-muted dark:text-dark-text-muted">CNI / Passeport</p>
                    <p className="mt-1 font-mono">{dossier.promoteurCni ?? '—'}</p>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold">
              <FileText className="h-4 w-4 text-primary" /> Pièces justificatives ({dossier.documents.length})
            </h2>
            <div className="space-y-3">
              {dossier.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 rounded-xl border border-light-border p-3.5 text-xs dark:border-dark-border"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold">{doc.libelle}</p>
                      <p className="font-mono text-light-text-muted dark:text-dark-text-muted">
                        {doc.nomFichier ?? 'Aucun fichier'} {doc.tailleLabel ? `(${doc.tailleLabel})` : ''}
                      </p>
                      {doc.commentaire && <p className="mt-1 text-amber-600">{doc.commentaire}</p>}
                    </div>
                    <Badge
                      variant={
                        doc.statut === 'VALIDE'
                          ? 'success'
                          : doc.statut === 'A_REMPLACER'
                            ? 'destructive'
                            : 'info'
                      }
                    >
                      {doc.statut === 'VALIDE' ? (
                        <BadgeCheck data-icon="inline-start" />
                      ) : doc.statut === 'A_REMPLACER' ? (
                        <AlertTriangle data-icon="inline-start" />
                      ) : (
                        <Spinner data-icon="inline-start" />
                      )}
                      {doc.statut}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {doc.fichierDisponible && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={<Download className="h-3.5 w-3.5" />}
                        onClick={() =>
                          void downloadAuthenticatedFile(
                            `/api/super-admin/verifications/${dossier.id}/documents/${doc.id}/download`,
                            doc.nomFichier ?? `document-${doc.id}`
                          ).catch((err) => toast.error('Téléchargement impossible', (err as Error).message))
                        }
                      >
                        Télécharger
                      </Button>
                    )}
                    {doc.fichierDisponible && doc.statut !== 'VALIDE' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        loading={reviewingDocId === doc.id}
                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => void handleReviewDocument(doc.id, 'VALIDE')}
                      >
                        Valider la pièce
                      </Button>
                    )}
                    {doc.statut !== 'A_REMPLACER' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setRejectDocId(rejectDocId === doc.id ? null : doc.id);
                          setRejectComment('');
                        }}
                      >
                        Demander un remplacement
                      </Button>
                    )}
                  </div>

                  {rejectDocId === doc.id && (
                    <div className="flex flex-col gap-2 border-t border-light-border pt-2 dark:border-dark-border">
                      <Textarea
                        label="Motif du remplacement"
                        rows={2}
                        placeholder="Ex : Document illisible, expiré ou non signé..."
                        value={rejectComment}
                        onChange={(e) => setRejectComment(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <Button type="button" size="sm" variant="secondary" onClick={() => setRejectDocId(null)}>
                          Annuler
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          loading={reviewingDocId === doc.id}
                          onClick={() => void handleReviewDocument(doc.id, 'A_REMPLACER', rejectComment)}
                        >
                          Confirmer
                        </Button>
                      </div>
                    </div>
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
                    <p className="text-light-text-secondary dark:text-dark-text-secondary">
                      Par {h.auteur} {h.details ? `· ${h.details}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-light-text-muted dark:text-dark-text-muted">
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
              <ShieldAlert className="h-4 w-4 text-primary" /> Décision réglementaire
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
