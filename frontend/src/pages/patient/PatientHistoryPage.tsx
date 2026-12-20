import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, History, Search } from 'lucide-react';
import { apiFetch, downloadPdf } from '../../lib/api';
import { formatDateFr, formatDateTimeFr } from '../../lib/format';
import { normalizeText } from '../../lib/patientDiscovery';
import { DossierMedicalDetail, PatientAdminDetail } from '../../types/api';
import { RdvStatusBadge } from '../../components/ui/Badge';
import { EmptyState, Skeleton } from '../../components/ui/DataFeedback';

export const PatientHistoryPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');

  const { data: dossier, isLoading: dossierLoading } = useQuery({
    queryKey: ['patient-dossier-medical'],
    queryFn: () => apiFetch<DossierMedicalDetail>('/api/patient/dossier-medical'),
  });

  const { data: space, isLoading: spaceLoading } = useQuery({
    queryKey: ['patient-space'],
    queryFn: () => apiFetch<PatientAdminDetail>('/api/patient/mon-espace'),
  });

  const consultations = dossier?.consultations || [];
  const ordonnances = dossier?.ordonnances || [];
  const pastAppointments = useMemo(
    () => (space?.rendezVous || []).filter((r) => r.statut === 'TERMINE' || r.statut === 'EN_CONSULTATION'),
    [space]
  );

  const specialties = useMemo(() => {
    const set = new Set<string>();
    consultations.forEach((c) => set.add(c.praticienSpecialite));
    pastAppointments.forEach((r) => set.add(r.praticienSpecialite));
    return Array.from(set);
  }, [consultations, pastAppointments]);

  const filteredConsultations = useMemo(() => {
    const q = normalizeText(search);
    return consultations.filter((c) => {
      const matchQ =
        !q ||
        normalizeText(`${c.praticienNomComplet} ${c.praticienSpecialite} ${c.motif} ${c.diagnostic || ''} ${c.conduiteATenir || ''}`).includes(q);
      const matchSpec = specialtyFilter === 'all' || c.praticienSpecialite === specialtyFilter;
      return matchQ && matchSpec;
    });
  }, [consultations, search, specialtyFilter]);

  const filteredAppointments = useMemo(() => {
    const q = normalizeText(search);
    return pastAppointments.filter((r) => {
      const matchQ =
        !q || normalizeText(`${r.praticienNomComplet} ${r.praticienSpecialite} ${r.motifLibelle}`).includes(q);
      const matchSpec = specialtyFilter === 'all' || r.praticienSpecialite === specialtyFilter;
      return matchQ && matchSpec;
    });
  }, [pastAppointments, search, specialtyFilter]);

  if (dossierLoading || spaceLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold">Historique de mes consultations</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Comptes rendus de consultations passées et ordonnances associées.
          </p>
        </div>
        <Link
          to="/patient/dossier-medical"
          className="text-xs font-medium text-[#1B787B] hover:underline dark:text-[#2F8A8D]"
        >
          Mon dossier médical →
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3.5 py-2">
          <Search className="w-4 h-4 text-zinc-400 mr-2.5 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par médecin, motif ou conclusion..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            aria-label="Filtrer par spécialité"
            className="w-full h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 text-sm focus:outline-none dark:[color-scheme:dark]"
          >
            <option value="all">Toutes les spécialités</option>
            {specialties.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredConsultations.length === 0 && filteredAppointments.length === 0 ? (
        <EmptyState
          icon={<History className="w-5 h-5" />}
          title="Aucune consultation archivée"
          description="Vos consultations terminées apparaîtront ici avec leurs prescriptions."
          action={
            <Link
              to="/patient/recherche"
              className="inline-flex items-center rounded-lg bg-[#1B787B] px-4 py-2 text-xs font-medium text-white"
            >
              Trouver un médecin
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredConsultations.map((c) => {
            const relatedOrd = ordonnances.find((o) => o.consultationId === c.id);
            return (
              <article
                key={c.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-mono text-zinc-500">{formatDateTimeFr(c.dateConsultation)}</span>
                    <h2 className="mt-0.5 text-base font-semibold">{c.motif}</h2>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                      <Link to={`/patient/medecins/${c.praticienId}`} className="font-medium text-zinc-900 dark:text-zinc-100 hover:underline">
                        {c.praticienNomComplet}
                      </Link>{' '}
                      · {c.praticienSpecialite}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {relatedOrd && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadPdf(
                            `/api/patient/ordonnances/${relatedOrd.id}/pdf`,
                            `${relatedOrd.numeroOrdonnance}.pdf`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium hover:border-[#1B787B] hover:text-[#1B787B] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Ordonnance {relatedOrd.numeroOrdonnance}
                      </button>
                    )}
                    <Link
                      to={`/patient/reserver?praticienId=${c.praticienId}`}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium hover:border-zinc-400 transition-colors"
                    >
                      Reprendre RDV
                    </Link>
                  </div>
                </div>

                {(c.diagnostic || c.conduiteATenir || c.tensionArterielle || c.poidsKg || c.temperatureC) && (
                  <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                    {c.diagnostic && (
                      <div>
                        <dt className="text-zinc-500">Conclusion</dt>
                        <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{c.diagnostic}</dd>
                      </div>
                    )}
                    {c.conduiteATenir && (
                      <div>
                        <dt className="text-zinc-500">Conduite à tenir</dt>
                        <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{c.conduiteATenir}</dd>
                      </div>
                    )}
                    {(c.tensionArterielle || c.poidsKg || c.temperatureC) && (
                      <div>
                        <dt className="text-zinc-500">Constantes</dt>
                        <dd className="mt-0.5 font-mono text-zinc-900 dark:text-zinc-100">
                          {[
                            c.tensionArterielle ? `TA ${c.tensionArterielle}` : null,
                            c.poulsBpm ? `${c.poulsBpm} bpm` : null,
                            c.temperatureC ? `${c.temperatureC}°C` : null,
                            c.poidsKg ? `${c.poidsKg} kg` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
              </article>
            );
          })}

          {filteredConsultations.length === 0 &&
            filteredAppointments.map((r) => (
              <article
                key={r.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-mono text-zinc-500">{formatDateFr(r.dateRdv)}</span>
                  <h2 className="text-sm font-semibold">{r.motifLibelle}</h2>
                  <p className="text-xs text-zinc-500">
                    {r.praticienNomComplet} · {r.praticienSpecialite}
                  </p>
                </div>
                <RdvStatusBadge statut={r.statut} />
              </article>
            ))}
        </div>
      )}
    </div>
  );
};
