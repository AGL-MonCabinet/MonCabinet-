import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Download, FileCheck, Info, Search, ShieldCheck, Upload } from 'lucide-react';
import { apiFetch, ApiClientError, downloadFile } from '../../lib/api';
import { formatDateTimeFr } from '../../lib/format';
import { getTrackingToken, saveTrackingToken, TRACKING_TOKEN_HEADER } from '../../lib/trackingToken';
import { CabinetDossierDetail } from '../../types/api';
import { DossierStatusBadge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../stores/toastStore';

export const DossierTrackingPage: React.FC = () => {
  const { code } = useParams();
  const [searchCode, setSearchCode] = useState(code || '');
  const [activeCode, setActiveCode] = useState(code || '');
  const [trackingToken, setTrackingToken] = useState(() => getTrackingToken(code || '') || '');
  const [uploadingCode, setUploadingCode] = useState<string | null>(null);
  const [activationEmail, setActivationEmail] = useState('');
  const [activationPassword, setActivationPassword] = useState('');
  const [activationConfirmPassword, setActivationConfirmPassword] = useState('');
  const [activating, setActivating] = useState(false);

  const headers: Record<string, string> = trackingToken ? { [TRACKING_TOKEN_HEADER]: trackingToken } : {};

  const { data: dossier, isLoading, isError, refetch } = useQuery({
    queryKey: ['dossier-tracking', activeCode, trackingToken],
    queryFn: () => apiFetch<CabinetDossierDetail>(
      `/api/public/onboarding/suivi/${encodeURIComponent(activeCode)}`,
      { headers }
    ),
    enabled: Boolean(activeCode),
  });

  useEffect(() => {
    if (dossier?.jetonSuivi && dossier.jetonSuivi !== trackingToken) {
      saveTrackingToken(activeCode, dossier.jetonSuivi);
      setTrackingToken(dossier.jetonSuivi);
    }
  }, [dossier?.jetonSuivi, activeCode, trackingToken]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const nextCode = searchCode.trim();
    if (nextCode) {
      setActiveCode(nextCode);
      setTrackingToken(getTrackingToken(nextCode) || '');
    }
  };

  const handleTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const token = trackingToken.trim();
    if (!token) return;
    saveTrackingToken(activeCode, token);
    setTrackingToken(token);
    toast.success('Jeton enregistré', 'Vous pouvez désormais déposer ou télécharger vos pièces.');
  };

  const handleUpload = async (codeType: string, file: File) => {
    if (!file.size) return;
    setUploadingCode(codeType);
    try {
      const body = new FormData();
      body.append('fichier', file);
      await apiFetch<CabinetDossierDetail>(
        `/api/public/onboarding/suivi/${encodeURIComponent(activeCode)}/documents/${encodeURIComponent(codeType)}`,
        { method: 'POST', headers, body }
      );
      await refetch();
      toast.success('Pièce enregistrée', `${file.name} a été transmise pour vérification.`);
    } catch (err) {
      toast.error('Dépôt impossible', err instanceof ApiClientError ? err.message : 'Erreur lors du dépôt du fichier.');
    } finally {
      setUploadingCode(null);
    }
  };

  const handleDownload = async (codeType: string) => {
    try {
      await downloadFile(
        `/api/public/onboarding/suivi/${encodeURIComponent(activeCode)}/documents/${encodeURIComponent(codeType)}/download`,
        `${codeType}.pdf`,
        headers
      );
    } catch (err) {
      toast.error('Téléchargement impossible', err instanceof ApiClientError ? err.message : 'Erreur lors du téléchargement.');
    }
  };

  const handleActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCode || !dossier) return;
    if (!activationEmail.trim()) {
      toast.error('Adresse e-mail requise', 'Saisissez l’adresse e-mail du responsable du dossier.');
      return;
    }
    if (activationPassword.length < 12) {
      toast.error('Mot de passe invalide', 'Utilisez au moins 12 caractères.');
      return;
    }
    if (activationPassword !== activationConfirmPassword) {
      toast.error('Mot de passe différent', 'Confirmez exactement le même mot de passe.');
      return;
    }
    setActivating(true);
    try {
      await apiFetch<CabinetDossierDetail>('/api/public/onboarding/activate', {
        method: 'POST',
        body: JSON.stringify({
          numeroDossier: activeCode,
          email: activationEmail.trim(),
          password: activationPassword,
        }),
      });
      await refetch();
      setActivationPassword('');
      setActivationConfirmPassword('');
      toast.success('Compte activé', 'Votre mot de passe a été créé. Vous pouvez maintenant vous connecter.');
    } catch (err) {
      toast.error('Activation impossible', err instanceof Error ? err.message : 'Erreur lors de l’activation.');
    } finally {
      setActivating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      {/* Lookup Bar */}
      <form
        onSubmit={handleSearch}
        className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center gap-3"
      >
        <div className="flex-1 min-w-[220px] flex items-center gap-2 px-2">
          <Search className="w-4 h-4 text-light-outline" />
          <input
            type="text"
            required
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Numéro de dossier"
            aria-label="Numéro de dossier"
            className="w-full bg-transparent text-body-md font-mono focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-md"
          >
            Consulter
          </button>
        </div>
      </form>

      {!activeCode ? (
        <div className="p-8 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant text-center">
          <p className="font-headline text-headline-sm">Suivre une demande</p>
          <p className="mt-2 font-body text-body-sm text-light-on-surface-variant">
            Saisissez le numéro reçu après l&apos;enregistrement de votre demande.
          </p>
        </div>
      ) : isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : isError || !dossier ? (
        <div className="p-8 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant text-center space-y-2">
          <p className="font-headline text-headline-sm">Dossier introuvable</p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Vérifiez le numéro de dossier saisi ou déposez une nouvelle demande.
          </p>
        </div>
      ) : (
        <>
          {/* Dossier Header */}
          <section className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-headline text-headline-lg">{dossier.cabinetNom}</h1>
                <span className="font-mono text-mono-md px-2.5 py-0.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high">
                  {dossier.numeroDossier}
                </span>
                <DossierStatusBadge statut={dossier.statut} />
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Promoteur : {dossier.raisonSociale || dossier.promoteurNom} • Soumis le {formatDateTimeFr(dossier.dateSoumission)}
              </p>
            </div>
            {dossier.statut === 'APPROUVE' && dossier.passwordAccountActivated && (
              <Link
                to="/connexion"
                className="px-4 py-2 rounded-lg bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Accéder à mon espace cabinet →
              </Link>
            )}
          </section>

          {dossier.statut === 'APPROUVE' && !dossier.passwordAccountActivated && (
            <section className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-6 dark:border-dark-outline-variant dark:bg-dark-surface-container">
              <h2 className="font-headline text-headline-sm">Créer votre accès cabinet</h2>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Votre dossier est approuvé. Créez maintenant le mot de passe du responsable pour activer votre compte.
              </p>
              <form onSubmit={handleActivation} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-label text-label-md">Adresse e-mail du responsable</span>
                  <input
                    type="email"
                    required
                    value={activationEmail}
                    onChange={(e) => setActivationEmail(e.target.value)}
                    className="rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2.5 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md">Mot de passe</span>
                  <input
                    type="password"
                    required
                    minLength={12}
                    value={activationPassword}
                    onChange={(e) => setActivationPassword(e.target.value)}
                    className="rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2.5 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md">Confirmer le mot de passe</span>
                  <input
                    type="password"
                    required
                    minLength={12}
                    value={activationConfirmPassword}
                    onChange={(e) => setActivationConfirmPassword(e.target.value)}
                    className="rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2.5 dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
                  />
                </label>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={activating}
                    className="rounded-lg bg-light-primary px-5 py-2.5 font-label text-label-lg text-white disabled:opacity-60 dark:bg-dark-primary dark:text-dark-on-primary"
                  >
                    {activating ? 'Activation...' : 'Créer mon mot de passe'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Visual Timeline */}
          <section className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6">
            <h2 className="font-headline text-headline-sm mb-4">Progression du dossier</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-label text-label-md">1. Dossier soumis</p>
                  <span className="font-body text-body-sm">{formatDateTimeFr(dossier.dateSoumission)}</span>
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container flex items-center gap-3">
                <FileCheck className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-label text-label-md">2. Vérification</p>
                  <span className="font-body text-body-sm">Analyse documentaire</span>
                </div>
              </div>
              <div
                className={`p-3.5 rounded-lg flex items-center gap-3 ${
                  dossier.statut === 'COMPLEMENT_DEMANDE' || dossier.statut === 'DOCUMENTS_MANQUANTS'
                    ? 'bg-light-warning-container text-light-on-warning-container'
                    : 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                }`}
              >
                <Clock className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-label text-label-md">3. Conformité pièces</p>
                  <span className="font-body text-body-sm">
                    {dossier.statut === 'COMPLEMENT_DEMANDE' || dossier.statut === 'DOCUMENTS_MANQUANTS'
                      ? 'Action requise'
                      : 'Contrôlé'}
                  </span>
                </div>
              </div>
              <div
                className={`p-3.5 rounded-lg flex items-center gap-3 ${
                  dossier.statut === 'APPROUVE'
                    ? 'bg-light-success-container text-light-on-success-container'
                    : dossier.statut === 'REJETE' || dossier.statut === 'SUSPENDU'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant'
                }`}
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-label text-label-md">4. Décision finale</p>
                  <span className="font-body text-body-sm">
                    {dossier.statut === 'APPROUVE' ? 'Cabinet activé' : dossier.statut === 'REJETE' ? 'Rejeté' : 'À venir'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 flex flex-col gap-6">
              {dossier.motifDecision && (
                <article
                  className={`p-5 rounded-xl flex flex-col gap-2 ${
                    dossier.statut === 'APPROUVE'
                      ? 'bg-light-success-container text-light-on-success-container'
                      : dossier.statut === 'REJETE' || dossier.statut === 'SUSPENDU'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-warning-container text-light-on-warning-container'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Info className="w-5 h-5 shrink-0" />
                    <h3 className="font-title text-title-md">Décision / Observation administrative</h3>
                  </div>
                  <p className="font-body text-body-sm">{dossier.motifDecision}</p>
                </article>
              )}

              <article className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col gap-3">
                <h3 className="font-headline text-headline-sm">Historique des vérifications</h3>
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-sm">
                  {dossier.history.map((h) => (
                    <div key={h.id} className="py-2.5">
                      <p className="font-medium">
                        {formatDateTimeFr(h.dateEvenement)} — {h.evenement}
                      </p>
                      <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {h.auteur} {h.details ? `• ${h.details}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <article className="lg:col-span-7 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-headline-sm">Pièces justificatives</h2>
                {!trackingToken && (
                  <span className="px-2.5 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm">
                    Jeton requis pour le dépôt
                  </span>
                )}
              </div>

              {!trackingToken && (
                <form
                  onSubmit={handleTokenSubmit}
                  className="rounded-lg border border-light-outline-variant bg-light-surface p-3 flex flex-wrap items-end gap-2 dark:border-dark-outline-variant dark:bg-dark-surface-container-high"
                >
                  <label className="flex flex-1 min-w-[200px] flex-col gap-1">
                    <span className="font-label text-label-sm">Jeton privé de suivi</span>
                    <input
                      type="password"
                      value={trackingToken}
                      onChange={(e) => setTrackingToken(e.target.value)}
                      placeholder="Collez le jeton reçu à l'inscription"
                      className="rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-sm dark:border-dark-outline-variant dark:bg-dark-surface-container-low"
                    />
                  </label>
                  <button
                    type="submit"
                    className="rounded-lg bg-light-primary px-4 py-2 font-label text-label-md text-white dark:bg-dark-primary dark:text-dark-on-primary"
                  >
                    Activer
                  </button>
                </form>
              )}

              <div className="flex flex-col gap-3">
                {dossier.documents.map((doc) => {
                  const canUpload = Boolean(trackingToken) && !['APPROUVE', 'REJETE', 'SUSPENDU', 'EN_VERIFICATION'].includes(dossier.statut);
                  return (
                    <div
                      key={doc.id}
                      className={`p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border flex flex-col gap-3 ${
                        doc.statut === 'A_REMPLACER' ? 'border-warning' : 'border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-title text-title-md">{doc.libelle}</p>
                          <span className="font-mono text-mono-md text-light-on-surface-variant">
                            {doc.nomFichier
                              ? `${doc.nomFichier}${doc.tailleLabel ? ` (${doc.tailleLabel})` : ''}`
                              : 'Aucun fichier transmis'}
                          </span>
                          {doc.commentaire && (
                            <p className="mt-1 font-body text-body-sm text-warning">Observation : {doc.commentaire}</p>
                          )}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                            doc.statut === 'A_REMPLACER'
                              ? 'bg-light-error-container text-light-on-error-container'
                              : doc.statut === 'VALIDE'
                                ? 'bg-light-success-container text-light-on-success-container'
                                : 'bg-light-warning-container text-light-on-warning-container'
                          }`}
                        >
                          {doc.statut === 'A_REMPLACER'
                            ? 'À remplacer'
                            : doc.statut === 'VALIDE'
                              ? 'Validé'
                              : doc.statut === 'EN_ATTENTE'
                                ? 'À fournir'
                                : 'Déposé'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {doc.fichierDisponible && (
                          <button
                            type="button"
                            onClick={() => handleDownload(doc.codeType)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-light-outline-variant px-3 py-1.5 font-label text-label-sm hover:bg-light-surface-container-low dark:border-dark-outline-variant"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            Télécharger
                          </button>
                        )}
                        {canUpload && (
                          <label className="inline-flex items-center gap-1.5 rounded-lg bg-light-primary px-3 py-1.5 font-label text-label-sm text-white cursor-pointer dark:bg-dark-primary dark:text-dark-on-primary">
                            <Upload className="h-4 w-4" aria-hidden="true" />
                            {uploadingCode === doc.codeType
                              ? 'Envoi...'
                              : doc.fichierDisponible
                                ? 'Remplacer la pièce'
                                : 'Déposer la pièce'}
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                              className="sr-only"
                              disabled={uploadingCode !== null}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) handleUpload(doc.codeType, file);
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Le dépôt, le remplacement et le téléchargement des pièces sont protégés par votre jeton privé de suivi (PDF, PNG, JPEG ou WEBP · 10 Mo max).
              </p>
            </article>
          </div>
        </>
      )}
    </div>
  );
};
