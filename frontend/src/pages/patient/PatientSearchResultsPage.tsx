import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import {
  MEDICAL_SPECIALTIES,
  matchesAvailability,
  matchesEstablishmentType,
  matchesLocation,
  matchesSpecialty,
  normalizeText,
} from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { PublicDiscoveryCatalog } from '../../types/api';
import { PatientSearchBar, PatientSearchFilters } from '../../components/patient/PatientSearchBar';
import { PatientDoctorCard } from '../../components/patient/PatientDoctorCard';
import { PatientClinicCard } from '../../components/patient/PatientClinicCard';
import { Skeleton } from '../../components/ui/DataFeedback';

export const PatientSearchResultsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const addRecentSearch = usePatientStore((s) => s.addRecentSearch);

  const vueParam = searchParams.get('vue') || 'tous';
  const [activeTab, setActiveTab] = useState<'tous' | 'medecins' | 'cliniques'>(
    vueParam === 'cliniques' ? 'cliniques' : vueParam === 'medecins' ? 'medecins' : 'tous'
  );
  const [sortBy, setSortBy] = useState<'pertinence' | 'tarif-asc' | 'disponibilite'>('pertinence');

  const [filters, setFilters] = useState<PatientSearchFilters>({
    q: searchParams.get('q') || '',
    localisation: searchParams.get('localisation') || 'all',
    specialite: searchParams.get('specialite') || 'all',
    disponibilite: searchParams.get('disponibilite') || 'all',
    type: searchParams.get('type') || 'all',
  });

  useEffect(() => {
    const nextVue = searchParams.get('vue');
    if (nextVue === 'cliniques') setActiveTab('cliniques');
    else if (nextVue === 'medecins') setActiveTab('medecins');
    else setActiveTab('tous');

    setFilters({
      q: searchParams.get('q') || '',
      localisation: searchParams.get('localisation') || 'all',
      specialite: searchParams.get('specialite') || 'all',
      disponibilite: searchParams.get('disponibilite') || 'all',
      type: searchParams.get('type') || 'all',
    });
  }, [searchParams]);

  const { data: catalog, isLoading } = useQuery({
    queryKey: ['public-discovery'],
    queryFn: () => apiFetch<PublicDiscoveryCatalog>('/api/public/discovery'),
  });

  const syncParams = (next: PatientSearchFilters, nextVue?: string) => {
    if (next.q.trim()) addRecentSearch(next.q.trim());
    const params = new URLSearchParams();
    if (next.q.trim()) params.set('q', next.q.trim());
    if (next.localisation !== 'all') params.set('localisation', next.localisation);
    if (next.specialite !== 'all') params.set('specialite', next.specialite);
    if (next.disponibilite !== 'all') params.set('disponibilite', next.disponibilite);
    if (next.type !== 'all') params.set('type', next.type);
    const vue = nextVue ?? searchParams.get('vue');
    if (vue && vue !== 'tous') params.set('vue', vue);
    setSearchParams(params);
  };

  const doctors = useMemo(() => {
    const list = (catalog?.praticiens || []).filter((doc) => {
      const query = normalizeText(filters.q);
      const searchable = normalizeText(
        `${doc.nomComplet} ${doc.specialite} ${doc.bio || ''} ${doc.cabinetNom} ${doc.commune} ${doc.adresse} ${doc.typeEtablissement}`
      );
      return (
        (!query || searchable.includes(query)) &&
        matchesLocation(doc, filters.localisation) &&
        matchesSpecialty(doc.specialite, filters.specialite) &&
        matchesAvailability(doc.prochainsCreneaux, filters.disponibilite) &&
        matchesEstablishmentType(doc.typeEtablissement, filters.type)
      );
    });

    if (sortBy === 'tarif-asc') {
      return [...list].sort((a, b) => a.tarifConsultationFcfa - b.tarifConsultationFcfa);
    }
    if (sortBy === 'disponibilite') {
      return [...list].sort((a, b) => {
        const aDate = a.prochainsCreneaux[0]?.dateCreneau || '9999-12-31';
        const bDate = b.prochainsCreneaux[0]?.dateCreneau || '9999-12-31';
        return aDate.localeCompare(bDate);
      });
    }
    return list;
  }, [catalog, filters, sortBy]);

  const clinics = useMemo(() => {
    return (catalog?.cabinets || []).filter((cab) => {
      const query = normalizeText(filters.q);
      const searchable = normalizeText(
        `${cab.nom} ${cab.slogan} ${cab.specialitePrincipale} ${cab.specialites.join(' ')} ${cab.commune} ${cab.adresse} ${cab.typeEtablissement}`
      );
      return (
        (!query || searchable.includes(query)) &&
        matchesLocation(cab, filters.localisation) &&
        matchesSpecialty([cab.specialitePrincipale, ...cab.specialites], filters.specialite) &&
        matchesEstablishmentType(cab.typeEtablissement, filters.type)
      );
    });
  }, [catalog, filters]);

  const showSpecialtiesDrawer = searchParams.get('vue') === 'specialites';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <Link to="/patient" className="text-xs text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white">
              ← Accueil
            </Link>
            <h1 className="mt-1 font-headline text-2xl font-semibold">
              {showSpecialtiesDrawer ? 'Spécialités médicales & Praticiens' : 'Résultats de recherche'}
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Trier par</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Trier les résultats"
              className="h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
            >
              <option value="pertinence">Pertinence</option>
              <option value="disponibilite">Prochaine disponibilité</option>
              <option value="tarif-asc">Tarif croissant</option>
            </select>
          </div>
        </div>

        <PatientSearchBar
          filters={filters}
          onChange={setFilters}
          onSubmit={(next) => syncParams(next)}
          specialties={catalog?.specialites}
          locations={catalog?.communes}
          compact
        />

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              const next = { ...filters, specialite: 'all' };
              setFilters(next);
              syncParams(next);
            }}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              filters.specialite === 'all'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
            }`}
          >
            Toutes
          </button>
          {MEDICAL_SPECIALTIES.map((sp) => {
            const active = normalizeText(filters.specialite) === normalizeText(sp.label);
            return (
              <button
                key={sp.slug}
                type="button"
                onClick={() => {
                  const next = { ...filters, specialite: active ? 'all' : sp.label };
                  setFilters(next);
                  syncParams(next);
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                }`}
              >
                {sp.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Filtrer par type de résultat" className="flex items-center gap-4 border-b border-zinc-200 dark:border-zinc-800">
        {[
          { id: 'tous', label: `Tout (${doctors.length + clinics.length})` },
          { id: 'medecins', label: `Médecins (${doctors.length})` },
          { id: 'cliniques', label: `Cliniques & Cabinets (${clinics.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`pb-2.5 text-sm border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-[#1B787B] text-zinc-950 dark:text-white font-semibold'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {(activeTab === 'tous' || activeTab === 'medecins') && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Médecins ({doctors.length})
              </h2>
              {doctors.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center">
                  <p className="text-sm font-medium">Aucun praticien trouvé</p>
                  <p className="mt-1 text-xs text-zinc-500">Modifiez votre recherche ou élargissez la localisation.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 auto-rows-fr">
                  {doctors.map((doctor) => (
                    <PatientDoctorCard key={doctor.id} doctor={doctor} />
                  ))}
                </div>
              )}
            </section>
          )}

          {(activeTab === 'tous' || activeTab === 'cliniques') && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Cliniques &amp; Cabinets ({clinics.length})
              </h2>
              {clinics.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center">
                  <p className="text-sm font-medium">Aucun établissement trouvé</p>
                  <p className="mt-1 text-xs text-zinc-500">Modifiez le type d’établissement ou la commune.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 auto-rows-fr">
                  {clinics.map((clinic) => (
                    <PatientClinicCard key={clinic.slug} clinic={clinic} />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
