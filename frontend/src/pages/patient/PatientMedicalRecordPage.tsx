import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { apiFetch, ApiClientError, downloadFile, downloadPdf } from '../../lib/api';
import { formatDateFr, formatDateTimeFr } from '../../lib/format';
import { DossierMedicalDetail } from '../../types/api';
import { EmptyState, Skeleton } from '../../components/ui/DataFeedback';
import { toast } from '../../stores/toastStore';

export const PatientMedicalRecordPage: React.FC = () => {
  const [tab, setTab] = useState<'synthese' | 'ordonnances' | 'documents' | 'acces'>('synthese');

  const { data: dossier, isLoading } = useQuery({
    queryKey: ['patient-dossier-medical'],
    queryFn: () => apiFetch<DossierMedicalDetail>('/api/patient/dossier-medical'),
  });

  if (isLoading || !dossier) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-headline text-2xl font-semibold">Mon dossier médical</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Antécédents, allergies, ordonnances signées et traçabilité d’accès (Loi n° 2013-450).
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Sections du dossier médical"
        className="flex items-center gap-5 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto"
      >
        {[
          { id: 'synthese', label: 'Synthèse santé' },
          { id: 'ordonnances', label: `Ordonnances (${dossier.ordonnances.length})` },
          { id: 'documents', label: `Documents (${dossier.documents.length})` },
          { id: 'acces', label: `Journal d’accès (${dossier.accesAudit.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`whitespace-nowrap pb-2.5 text-sm border-b-2 transition-colors ${
              tab === item.id
                ? 'border-[#1B787B] text-zinc-950 dark:text-white font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'synthese' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-1">
            <h2 className="text-xs font-medium text-zinc-500">Groupe sanguin</h2>
            <p className="font-headline text-2xl font-semibold">{dossier.groupeSanguin || 'Non renseigné'}</p>
          </article>

          <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-1">
            <h2 className="text-xs font-medium text-zinc-500">Allergies connues</h2>
            <p className="text-sm font-medium">{dossier.allergies || 'Aucune allergie connue déclarée'}</p>
          </article>

          <article className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-1">
            <h2 className="text-xs font-medium text-zinc-500">Antécédents</h2>
            <p className="text-sm">{dossier.antecedents || 'Aucun antécédent médical renseigné'}</p>
          </article>

          {dossier.notesGenerales && (
            <article className="md:col-span-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-1">
              <h2 className="text-xs font-medium text-zinc-500">Notes de suivi</h2>
              <p className="text-sm">{dossier.notesGenerales}</p>
            </article>
          )}
        </div>
      )}

      {tab === 'ordonnances' && (
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6">
          {dossier.ordonnances.length === 0 ? (
            <EmptyState
              title="Aucune ordonnance disponible"
              description="Vos ordonnances médicales signées seront téléchargeables ici au format PDF."
            />
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {dossier.ordonnances.map((ord) => (
                <div key={ord.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">
                      Ordonnance <span className="font-mono">{ord.numeroOrdonnance}</span>
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatDateFr(ord.dateOrdonnance)} · {ord.praticienNomComplet} ({ord.praticienSpecialite})
                    </p>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300">
                      {ord.lignes.map((l) => `${l.medicament} (${l.posologie})`).join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadPdf(`/api/patient/ordonnances/${ord.id}/pdf`, `${ord.numeroOrdonnance}.pdf`)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-2 text-xs font-medium hover:border-[#1B787B] hover:text-[#1B787B] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    PDF A4
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'documents' && (
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6">
          {dossier.documents.length === 0 ? (
            <EmptyState
              title="Aucun document médical"
              description="Vos résultats d’analyses, bilans d’imagerie et certificats apparaîtront ici."
            />
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {dossier.documents.map((doc) => (
                <div key={doc.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">{doc.titre}</p>
                    <p className="text-xs text-zinc-500">
                      {formatDateFr(doc.dateDocument)} · {doc.praticienNomComplet} · {doc.nomFichier} ({doc.tailleLabel})
                    </p>
                    {doc.resume && <p className="text-xs text-zinc-700 dark:text-zinc-300">{doc.resume}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs font-medium">
                      {doc.categorie}
                    </span>
                    {doc.fichierDisponible && (
                      <button
                        type="button"
                        onClick={() => void downloadFile(`/api/patient/documents/${doc.id}/download`, doc.nomFichier)
                          .catch((err) => toast.error('Téléchargement impossible', err instanceof ApiClientError ? err.message : 'Erreur.'))}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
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
        </section>
      )}

      {tab === 'acces' && (
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 space-y-3">
          <h2 className="text-base font-semibold">Traçabilité des accès</h2>
          {dossier.accesAudit.length === 0 ? (
            <p className="py-6 text-sm text-zinc-500">Aucun accès enregistré.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
              {dossier.accesAudit.map((a) => (
                <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{a.utilisateurNom}</p>
                    <span className="text-xs text-zinc-500">{a.details || a.action}</span>
                  </div>
                  <span className="font-mono text-xs text-zinc-500">{formatDateTimeFr(a.dateAcces)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
