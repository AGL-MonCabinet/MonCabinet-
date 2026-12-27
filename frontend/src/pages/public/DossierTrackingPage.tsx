import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, FileCheck, FileUp, Info, Search, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateTimeFr } from '../../lib/format';
import { CabinetDossierDetail } from '../../types/api';
import { DossierStatusBadge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../stores/toastStore';

export const DossierTrackingPage: React.FC = () => {
  const { code } = useParams();
  const [searchCode, setSearchCode] = useState(code || '');
  const [activeCode, setActiveCode] = useState(code || '');
  const [activationEmail, setActivationEmail] = useState('');
  const [activationPassword, setActivationPassword] = useState('');
  const [activationConfirmPassword, setActivationConfirmPassword] = useState('');
  const [activating, setActivating] = useState(false);
  const [uploadingDocId, setUploadingDocId] = useState<number | null>(null);

  const { data: dossier, isLoading, isError, refetch } = useQuery({
    queryKey: ['dossier-tracking', activeCode],
    queryFn: () => apiFetch<CabinetDossierDetail>(`/api/public/onboarding/suivi/${encodeURIComponent(activeCode)}`),
    enabled: Boolean(activeCode),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCode.trim()) setActiveCode(searchCode.trim());
  };

  const handleDocumentUpload = async (docId: number, file: File | null) => {
    if (!file || !activeCode) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      toast.error('Format non accepté', 'Utilisez un fichier PDF, JPG ou PNG.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Fichier trop volumineux', 'La taille maximale autorisée est de 10 Mo.');
      return;
    }
    setUploadingDocId(docId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await apiFetch<CabinetDossierDetail>(
        `/api/public/onboarding/suivi/${encodeURIComponent(activeCode)}/documents/${docId}`,
        { method: 'POST', body: fd }
      );
      await refetch();
      toast.success('Pièce transmise', `${file.name} a bien été enregistré.`);
    } catch (err) {
      toast.error('Envoi impossible', err instanceof Error ? err.message : 'Erreur lors du dépôt.');
    } finally {
      setUploadingDocId(null);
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
            {(() => {
              const totalDocs = dossier.documents.length;
              const providedDocs = dossier.documents.filter(
                (d) => d.statut === 'DEPOSE' || d.statut === 'VALIDE'
              ).length;
              const allValidated = totalDocs > 0 && dossier.documents.every((d) => d.statut === 'VALIDE');
              const isActionRequired =
                dossier.statut === 'DOCUMENTS_MANQUANTS' || dossier.statut === 'COMPLEMENT_DEMANDE';
              const isClosed =
                dossier.statut === 'APPROUVE' ||
                dossier.statut === 'REJETE' ||
                dossier.statut === 'SUSPENDU';

              const stepTone = (tone: 'done' | 'active' | 'warning' | 'error' | 'pending') => {
                if (tone === 'done') {
                  return 'bg-light-success-container text-light-on-success-container';
                }
                if (tone === 'active') {
                  return 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container';
                }
                if (tone === 'warning') {
                  return 'bg-light-warning-container text-light-on-warning-container';
                }
                if (tone === 'error') {
                  return 'bg-light-error-container text-light-on-error-container';
                }
                return 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant';
              };

              const step2Tone: 'done' | 'active' | 'pending' = isClosed
                ? 'done'
                : dossier.statut === 'DOCUMENTS_MANQUANTS'
                  ? 'pending'
                  : 'active';
              const step2Label = isClosed
                ? 'Effectuée'
                : dossier.statut === 'DOCUMENTS_MANQUANTS'
                  ? 'En attente des pièces'
                  : dossier.statut === 'SOUMIS'
                    ? 'En attente d’instruction'
                    : 'Analyse en cours';

              const step3Tone: 'done' | 'warning' | 'pending' =
                dossier.statut === 'APPROUVE' || allValidated
                  ? 'done'
                  : isActionRequired
                    ? 'warning'
                    : 'pending';
              const step3Label =
                dossier.statut === 'APPROUVE' || allValidated
                  ? 'Toutes validées'
                  : isActionRequired
                    ? `Action requise (${providedDocs}/${totalDocs})`
                    : dossier.statut === 'REJETE' || dossier.statut === 'SUSPENDU'
                      ? 'Clôturé'
                      : `${providedDocs}/${totalDocs} déposée(s)`;

              const step4Tone: 'done' | 'error' | 'pending' =
                dossier.statut === 'APPROUVE'
                  ? 'done'
                  : dossier.statut === 'REJETE' || dossier.statut === 'SUSPENDU'
                    ? 'error'
                    : 'pending';
              const step4Label =
                dossier.statut === 'APPROUVE'
                  ? dossier.passwordAccountActivated
                    ? 'Cabinet activé'
                    : 'Approuvé — activez votre accès'
                  : dossier.statut === 'REJETE'
                    ? 'Demande rejetée'
                    : dossier.statut === 'SUSPENDU'
                      ? 'Dossier suspendu'
                      : 'À venir';

              return (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className={`p-3.5 rounded-lg flex items-center gap-3 ${stepTone('done')}`}>
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-label text-label-md">1. Dossier soumis</p>
                      <span className="font-body text-body-sm">{formatDateTimeFr(dossier.dateSoumission)}</span>
                    </div>
                  </div>
                  <div className={`p-3.5 rounded-lg flex items-center gap-3 ${stepTone(step2Tone)}`}>
                    <FileCheck className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-label text-label-md">2. Vérification</p>
                      <span className="font-body text-body-sm">{step2Label}</span>
                    </div>
                  </div>
                  <div className={`p-3.5 rounded-lg flex items-center gap-3 ${stepTone(step3Tone)}`}>
                    <Clock className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-label text-label-md">3. Conformité pièces</p>
                      <span className="font-body text-body-sm">{step3Label}</span>
                    </div>
                  </div>
                  <div className={`p-3.5 rounded-lg flex items-center gap-3 ${stepTone(step4Tone)}`}>
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-label text-label-md">4. Décision finale</p>
                      <span className="font-body text-body-sm">{step4Label}</span>
                    </div>
                  </div>
                </div>
              );
            })()}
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
              <h2 className="font-headline text-headline-sm">Pièces justificatives</h2>
              <div className="flex flex-col gap-3">
                {dossier.documents.map((doc) => {
                  const canUpload =
                    doc.statut !== 'VALIDE' &&
                    dossier.statut !== 'APPROUVE' &&
                    dossier.statut !== 'REJETE' &&
                    dossier.statut !== 'SUSPENDU';
                  const isUploading = uploadingDocId === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={`p-4 rounded-xl bg-light-surface dark:bg-dark-surface-container-high border flex flex-col gap-2 ${
                        doc.statut === 'A_REMPLACER' ? 'border-warning' : 'border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-title text-title-md">{doc.libelle}</p>
                          <span className="font-mono text-mono-md text-light-on-surface-variant">
                            {doc.nomFichier
                              ? `${doc.nomFichier}${doc.tailleLabel ? ` (${doc.tailleLabel})` : ''}`
                              : 'Aucun fichier transmis'}
                          </span>
                          {doc.commentaire && (
                            <p className="mt-1 font-body text-body-sm text-warning">{doc.commentaire}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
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
                          {canUpload && (
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-light-outline-variant px-3 py-1.5 font-label text-label-md hover:bg-muted/60 dark:border-dark-outline-variant">
                              <FileUp className="h-3.5 w-3.5 text-primary" />
                              <span>
                                {isUploading
                                  ? 'Envoi...'
                                  : doc.statut === 'EN_ATTENTE'
                                    ? 'Déposer'
                                    : 'Remplacer'}
                              </span>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                className="sr-only"
                                disabled={isUploading}
                                onChange={(e) => {
                                  void handleDocumentUpload(doc.id, e.target.files?.[0] ?? null);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Formats acceptés : PDF, JPG ou PNG (10 Mo max). Une fois toutes les pièces déposées, votre dossier passe automatiquement en file d&apos;instruction.
              </p>
            </article>
          </div>
        </>
      )}
    </div>
  );
};
