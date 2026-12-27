import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatTimeShort } from '../../lib/format';
import {
  matchesAvailability,
  matchesEstablishmentType,
  matchesLocation,
  matchesSpecialty,
  normalizeText,
} from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { PatientAdminDetail, PublicDiscoveryCatalog } from '../../types/api';
import { PatientSearchBar, PatientSearchFilters } from '../../components/patient/PatientSearchBar';
import { PatientDoctorCard } from '../../components/patient/PatientDoctorCard';
import { PatientClinicCard } from '../../components/patient/PatientClinicCard';
import { Skeleton } from '../../components/ui/DataFeedback';
import patientHeroBackdrop from '../../assets/pexels-4989174.jpg';

type ViewTab = 'tous' | 'medecins' | 'cliniques';
type SortOption = 'pertinence' | 'disponibilite' | 'tarif-asc';

const EMPTY_FILTERS: PatientSearchFilters = {
  q: '',
  localisation: 'all',
  specialite: 'all',
  disponibilite: 'all',
  type: 'all',
};

export const PatientHomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const recentSearches = usePatientStore((s) => s.recentSearches);
  const addRecentSearch = usePatientStore((s) => s.addRecentSearch);

  const resultsRef = useRef<HTMLElement>(null);

  const vueParam = searchParams.get('vue');
  const [activeTab, setActiveTab] = useState<ViewTab>(
    vueParam === 'cliniques' ? 'cliniques' : vueParam === 'medecins' ? 'medecins' : 'tous'
  );
  const [sortBy, setSortBy] = useState<SortOption>('pertinence');
  const [showAllDoctors, setShowAllDoctors] = useState(false);
  const [showAllClinics, setShowAllClinics] = useState(false);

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

  const { data: catalog, isLoading: catalogLoading } = useQuery({
    queryKey: ['public-discovery'],
    queryFn: () => apiFetch<PublicDiscoveryCatalog>('/api/public/discovery'),
  });

  const { data: patientSpace } = useQuery({
    queryKey: ['patient-space'],
    queryFn: () => apiFetch<PatientAdminDetail>('/api/patient/mon-espace'),
    retry: false,
  });

  const nextRdv = useMemo(() => {
    const list = patientSpace?.rendezVous || [];
    return list.find((r) => r.statut === 'PLANIFIE' || r.statut === 'ARRIVE' || r.statut === 'EN_RETARD');
  }, [patientSpace]);

  const syncUrl = (nextFilters: PatientSearchFilters, nextTab: ViewTab = activeTab) => {
    const params = new URLSearchParams();
    if (nextFilters.q.trim()) params.set('q', nextFilters.q.trim());
    if (nextFilters.localisation !== 'all') params.set('localisation', nextFilters.localisation);
    if (nextFilters.specialite !== 'all') params.set('specialite', nextFilters.specialite);
    if (nextFilters.disponibilite !== 'all') params.set('disponibilite', nextFilters.disponibilite);
    if (nextFilters.type !== 'all') params.set('type', nextFilters.type);
    if (nextTab !== 'tous') params.set('vue', nextTab);
    setSearchParams(params, { replace: true });
  };

  const applySearch = (nextFilters: PatientSearchFilters, shouldScroll = true) => {
    if (nextFilters.q.trim()) {
      addRecentSearch(nextFilters.q.trim());
    }
    setFilters(nextFilters);
    syncUrl(nextFilters);
    if (shouldScroll) {
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handleTabChange = (nextTab: ViewTab) => {
    setActiveTab(nextTab);
    syncUrl(filters, nextTab);
  };

  const handleResetAll = () => {
    setFilters(EMPTY_FILTERS);
    setActiveTab('tous');
    setSortBy('pertinence');
    setShowAllDoctors(false);
    setShowAllClinics(false);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    Boolean(filters.q.trim()) ||
    filters.localisation !== 'all' ||
    filters.specialite !== 'all' ||
    filters.disponibilite !== 'all' ||
    filters.type !== 'all';

  const filteredDoctors = useMemo(() => {
    const doctors = catalog?.praticiens || [];
    const query = normalizeText(filters.q);
    const list = doctors.filter((doc) => {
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

  const filteredClinics = useMemo(() => {
    const clinics = catalog?.cabinets || [];
    const query = normalizeText(filters.q);
    return clinics.filter((cab) => {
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

  const visibleDoctors =
    hasActiveFilters || showAllDoctors || activeTab === 'medecins'
      ? filteredDoctors
      : filteredDoctors.slice(0, 5);
  const visibleClinics =
    hasActiveFilters || showAllClinics || activeTab === 'cliniques'
      ? filteredClinics
      : filteredClinics.slice(0, 4);

  return (
    <div>
      {/* Branded Search Header */}
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#0E4649] dark:bg-[#092325]">
        <img
          src={patientHeroBackdrop}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_24%] opacity-40 dark:opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#082E31]/95 via-[#0E4649]/80 to-[#1B787B]/55 dark:from-[#051517]/95 dark:via-[#092325]/85 dark:to-[#124245]/60"
        />
        <div className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-2.5">
              <h1
                className="font-display text-3xl font-semibold tracking-tight text-white sm:text-[2.5rem] sm:leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Trouvez votre médecin et réservez en ligne
              </h1>
              <p className="max-w-xl text-sm text-white/75 sm:text-base">
                Praticiens, spécialités médicales, cabinets et cliniques disponibles près de chez vous.
              </p>
            </div>

            {nextRdv && (
              <Link
                to="/patient/rendez-vous"
                className="inline-flex shrink-0 items-center gap-2.5 self-start rounded-full border border-white/20 bg-white/[0.11] px-4 py-2 text-xs text-white/90 backdrop-blur-md transition-colors hover:border-white/35 hover:bg-white/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 lg:self-center"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#7EE0D6]" aria-hidden="true" />
                <span>
                  Prochain RDV : <strong className="font-semibold text-white">{formatDateFr(nextRdv.dateRdv)}</strong> à{' '}
                  <span className="font-mono tabular-nums">{formatTimeShort(nextRdv.heureDebut)}</span> · {nextRdv.praticienNomComplet}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/80" aria-hidden="true" />
              </Link>
            )}
          </div>

          <PatientSearchBar
            filters={filters}
            onChange={(next) => {
              setFilters(next);
              syncUrl(next);
            }}
            onSubmit={(next) => applySearch(next, true)}
            specialties={catalog?.specialites}
            locations={catalog?.communes}
            variant="hero"
          />

          {recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/65">
              <span className="mr-1">Recherches récentes :</span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => applySearch({ ...filters, q: term }, true)}
                  className="rounded-full bg-white/[0.06] px-3 py-1 text-white/85 transition-colors hover:bg-white/[0.14] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content — Single Unified Page */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Unified Results Section (Tabs + Sort + Doctors + Clinics on the same page) */}
        <section ref={resultsRef} id="resultats" className="scroll-mt-24 space-y-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800">
            <div role="tablist" aria-label="Filtrer par type de résultat" className="flex items-center gap-5">
              {[
                { id: 'tous' as const, label: `Tout (${filteredDoctors.length + filteredClinics.length})` },
                { id: 'medecins' as const, label: `Médecins (${filteredDoctors.length})` },
                { id: 'cliniques' as const, label: `Cliniques & Cabinets (${filteredClinics.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`pb-3 text-sm border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#1B787B] text-zinc-950 dark:border-[#76dcb4] dark:text-white font-semibold'
                      : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pb-2.5 text-xs text-zinc-500 dark:text-zinc-400">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 font-medium text-[#1B787B] hover:underline dark:text-[#76dcb4]"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Réinitialiser
                </button>
              )}
              <div className="flex items-center gap-2">
                <span>Trier par</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Trier les résultats"
                  className="h-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:border-[#1B787B] focus:outline-none dark:[color-scheme:dark]"
                >
                  <option value="pertinence">Pertinence</option>
                  <option value="disponibilite">Prochaine disponibilité</option>
                  <option value="tarif-asc">Tarif croissant</option>
                </select>
              </div>
            </div>
          </div>

          {/* Doctors */}
          {(activeTab === 'tous' || activeTab === 'medecins') && (
            <div aria-labelledby="heading-medecins" className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="heading-medecins" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                  {hasActiveFilters ? `Médecins (${filteredDoctors.length})` : 'Médecins recommandés'}
                </h2>
                {!hasActiveFilters && activeTab === 'tous' && filteredDoctors.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllDoctors((prev) => !prev)}
                    className="text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1"
                  >
                    {showAllDoctors ? 'Réduire' : `Tout voir (${filteredDoctors.length})`}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {catalogLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
                  <Skeleton className="h-64 rounded-2xl lg:col-span-6" />
                  <Skeleton className="h-64 rounded-2xl lg:col-span-6" />
                  <Skeleton className="h-64 rounded-2xl lg:col-span-4" />
                  <Skeleton className="h-64 rounded-2xl lg:col-span-4" />
                  <Skeleton className="h-64 rounded-2xl lg:col-span-4" />
                </div>
              ) : filteredDoctors.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center space-y-3">
                  <p className="text-sm font-medium">Aucun praticien ne correspond aux filtres sélectionnés.</p>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-1.5 text-xs font-medium hover:border-zinc-400"
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 auto-rows-fr">
                  {visibleDoctors.map((doctor, index) => {
                    const useFeatured =
                      !hasActiveFilters && activeTab === 'tous' && index < 2 && visibleDoctors.length >= 2;
                    return (
                      <div key={doctor.id} className={useFeatured ? 'lg:col-span-6' : 'lg:col-span-4'}>
                        <PatientDoctorCard doctor={doctor} featured={useFeatured} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Clinics & Cabinets */}
          {(activeTab === 'tous' || activeTab === 'cliniques') && (
            <div aria-labelledby="heading-cliniques" className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="heading-cliniques" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                  {hasActiveFilters
                    ? `Cliniques et cabinets (${filteredClinics.length})`
                    : 'Cliniques et cabinets disponibles'}
                </h2>
                {!hasActiveFilters && activeTab === 'tous' && filteredClinics.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllClinics((prev) => !prev)}
                    className="text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1"
                  >
                    {showAllClinics ? 'Réduire' : `Tout voir (${filteredClinics.length})`}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {catalogLoading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-56 rounded-2xl" />
                  ))}
                </div>
              ) : filteredClinics.length === 0 ? (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center">
                  <p className="text-sm font-medium">Aucun établissement trouvé</p>
                  <p className="mt-1 text-xs text-zinc-500">Modifiez le type d’établissement ou la commune.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 auto-rows-fr">
                  {visibleClinics.map((clinic) => (
                    <PatientClinicCard key={clinic.slug} clinic={clinic} />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
