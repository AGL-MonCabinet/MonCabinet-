import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  FileText,
  MapPin,
  MessageSquareText,
  MousePointerClick,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatTimeShort } from '../../lib/format';
import {
  LOCATION_OPTIONS,
  MEDICAL_SPECIALTIES,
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

type ViewTab = 'tous' | 'medecins' | 'cliniques';
type SortOption = 'pertinence' | 'disponibilite' | 'tarif-asc';

const EMPTY_FILTERS: PatientSearchFilters = {
  q: '',
  localisation: 'all',
  specialite: 'all',
  disponibilite: 'all',
  type: 'all',
};

const HIGHLIGHTS = [
  {
    icon: CalendarCheck,
    title: 'Toutes les disponibilités de votre docteur',
  },
  {
    icon: MousePointerClick,
    title: 'Un rendez-vous en 1 clic 24H/24 - 7J/7',
  },
  {
    icon: MessageSquareText,
    title: 'Rappel par SMS pour ne pas oublier',
  },
  {
    icon: FileText,
    title: 'Vos documents médicaux en ligne et en sécurité',
  },
];

export const PatientHomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const recentSearches = usePatientStore((s) => s.recentSearches);
  const addRecentSearch = usePatientStore((s) => s.addRecentSearch);
  const reduceMotion = useReducedMotion();

  const vueParam = searchParams.get('vue');
  const [activeTab, setActiveTab] = useState<ViewTab>(
    vueParam === 'cliniques' ? 'cliniques' : vueParam === 'medecins' ? 'medecins' : 'tous'
  );
  const [sortBy, setSortBy] = useState<SortOption>('pertinence');

  const initialFilters: PatientSearchFilters = {
    q: searchParams.get('q') || '',
    localisation: searchParams.get('localisation') || 'all',
    specialite: searchParams.get('specialite') || 'all',
    disponibilite: searchParams.get('disponibilite') || 'all',
    type: searchParams.get('type') || 'all',
  };

  const urlHasSearch =
    Boolean(initialFilters.q.trim()) ||
    initialFilters.localisation !== 'all' ||
    initialFilters.specialite !== 'all' ||
    initialFilters.disponibilite !== 'all' ||
    initialFilters.type !== 'all' ||
    vueParam === 'medecins' ||
    vueParam === 'cliniques';

  const [filters, setFilters] = useState<PatientSearchFilters>(initialFilters);
  const [hasSearched, setHasSearched] = useState(urlHasSearch);

  useEffect(() => {
    const nextVue = searchParams.get('vue');
    if (nextVue === 'cliniques') setActiveTab('cliniques');
    else if (nextVue === 'medecins') setActiveTab('medecins');
    else setActiveTab('tous');

    const nextFilters: PatientSearchFilters = {
      q: searchParams.get('q') || '',
      localisation: searchParams.get('localisation') || 'all',
      specialite: searchParams.get('specialite') || 'all',
      disponibilite: searchParams.get('disponibilite') || 'all',
      type: searchParams.get('type') || 'all',
    };
    setFilters(nextFilters);

    const anyParam =
      Boolean(nextFilters.q.trim()) ||
      nextFilters.localisation !== 'all' ||
      nextFilters.specialite !== 'all' ||
      nextFilters.disponibilite !== 'all' ||
      nextFilters.type !== 'all' ||
      nextVue === 'medecins' ||
      nextVue === 'cliniques';
    if (anyParam) {
      setHasSearched(true);
    }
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

  const locationList = useMemo(() => {
    const communes = catalog?.communes;
    return communes && communes.length > 0
      ? Array.from(new Set([...LOCATION_OPTIONS, ...communes]))
      : LOCATION_OPTIONS;
  }, [catalog?.communes]);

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

  const applySearch = (nextFilters: PatientSearchFilters) => {
    if (nextFilters.q.trim()) {
      addRecentSearch(nextFilters.q.trim());
    }
    setFilters(nextFilters);
    setHasSearched(true);
    syncUrl(nextFilters);
  };

  const handleTabChange = (nextTab: ViewTab) => {
    setActiveTab(nextTab);
    syncUrl(filters, nextTab);
  };

  const handleResetAll = () => {
    setFilters(EMPTY_FILTERS);
    setActiveTab('tous');
    setSortBy('pertinence');
    setHasSearched(false);
    setSearchParams({}, { replace: true });
  };

  const filteredDoctors = useMemo(() => {
    if (!hasSearched) return [];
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
  }, [catalog, filters, hasSearched, sortBy]);

  const filteredClinics = useMemo(() => {
    if (!hasSearched) return [];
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
  }, [catalog, filters, hasSearched]);

  const motionEase = [0.22, 1, 0.36, 1] as const;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!hasSearched ? (
        /* INITIAL SEARCH-FIRST LANDING — Zero practitioners or clinics shown yet */
        <motion.section
          key="search-landing"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
          transition={{ duration: 0.25, ease: motionEase }}
          className="relative isolate flex min-h-[calc(100vh-4.5rem)] flex-col justify-center overflow-hidden bg-white px-4 py-14 dark:bg-[#0c0e10] sm:px-6 sm:py-20"
        >
          {/* Minimal subtle grid backdrop (pure CSS, zero animation overhead) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(rgba(27,120,123,0.16)_1px,transparent_1px)] [background-size:28px_28px] dark:bg-[radial-gradient(rgba(118,220,180,0.13)_1px,transparent_1px)]"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 70% 62% at 50% 42%, #000 0%, transparent 100%)',
              maskImage:
                'radial-gradient(ellipse 70% 62% at 50% 42%, #000 0%, transparent 100%)',
            }}
          />

          {/* Soft ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[38%] z-0 h-[360px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1B787B]/[0.06] blur-3xl dark:bg-[#76dcb4]/[0.05]"
          />

          <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center text-center">
            {/* Top info pill — modern concentric appointment chip */}
            {nextRdv ? (
              <Link
                to="/patient/rendez-vous"
                className="group mb-8 inline-flex max-w-full items-center gap-3 rounded-2xl border border-black/[0.07] bg-white/85 p-1.5 pr-2 text-left shadow-[0_10px_30px_-14px_rgba(15,23,42,0.16)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1B787B]/35 hover:shadow-[0_16px_38px_-14px_rgba(27,120,123,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] dark:border-white/[0.1] dark:bg-[#141719]/85 dark:shadow-[0_12px_34px_-16px_rgba(0,0,0,0.65)] dark:hover:border-[#76dcb4]/40"
              >
                <span className="inline-flex shrink-0 items-center rounded-xl bg-[#1B787B]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#1B787B] dark:bg-[#76dcb4]/15 dark:text-[#76dcb4]">
                  RDV
                </span>

                <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-mono font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                    {formatDateFr(nextRdv.dateRdv)} · {formatTimeShort(nextRdv.heureDebut)}
                  </span>
                  <span className="hidden h-3 w-px bg-zinc-200 dark:bg-zinc-700 sm:inline-block" aria-hidden="true" />
                  <span className="truncate font-medium text-zinc-600 dark:text-zinc-300">
                    {nextRdv.praticienNomComplet}
                  </span>
                </span>

                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 transition-all duration-200 group-hover:bg-[#1B787B] group-hover:text-white dark:bg-white/[0.06] dark:text-zinc-300 dark:group-hover:bg-[#76dcb4] dark:group-hover:text-[#07110d]">
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ) : (
              <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[#1B787B]/15 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#135658] shadow-sm backdrop-blur-md dark:border-[#76dcb4]/20 dark:bg-[#141719]/80 dark:text-[#76dcb4]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Votre espace santé sécurisé · Côte d&apos;Ivoire</span>
              </div>
            )}

            {/* Centered headline with editorial weight contrast */}
            <h1
              className="max-w-2xl font-display text-3xl font-normal leading-[1.18] tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-[2.75rem]"
              style={{ textWrap: 'balance' }}
            >
              <strong className="font-bold text-zinc-950 dark:text-white">Rechercher</strong> le bon médecin
              <br className="hidden sm:block" /> pour <strong className="font-bold text-zinc-950 dark:text-white">vous et vos proches</strong>
            </h1>

            {/* Main centered capsule search bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applySearch(filters);
              }}
              role="search"
              aria-label="Rechercher un médecin, un établissement ou une spécialité"
              className="mt-10 w-full max-w-3xl rounded-2xl border border-[#2BB8BA]/60 bg-white p-1.5 shadow-[0_14px_40px_-18px_rgba(27,120,123,0.32)] transition-shadow focus-within:border-[#1B787B] focus-within:shadow-[0_18px_46px_-16px_rgba(27,120,123,0.42)] dark:border-[#76dcb4]/35 dark:bg-[#141719] dark:shadow-[0_18px_48px_-20px_rgba(0,0,0,0.75)] dark:focus-within:border-[#76dcb4]"
            >
              <div className="flex flex-col md:flex-row md:items-center">
                {/* Query */}
                <div className="flex flex-1 items-center gap-3 px-4 py-3">
                  <Search className="h-5 w-5 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
                  <input
                    type="search"
                    value={filters.q}
                    onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                    placeholder="Médecin, établissement, spécialité ..."
                    aria-label="Médecin, établissement, spécialité"
                    className="w-full bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-500 sm:text-[15px]"
                  />
                  {filters.q && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, q: '' }))}
                      aria-label="Effacer la recherche"
                      className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <span aria-hidden="true" className="hidden h-7 w-px bg-zinc-200 dark:bg-zinc-800 md:block" />

                {/* Location */}
                <div className="relative flex items-center gap-2.5 border-t border-zinc-100 px-4 py-3 dark:border-zinc-800 md:w-56 md:border-t-0">
                  <MapPin className="h-5 w-5 shrink-0 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
                  <select
                    value={filters.localisation}
                    onChange={(e) => setFilters((prev) => ({ ...prev, localisation: e.target.value }))}
                    aria-label="Où ?"
                    className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium text-zinc-700 focus:outline-none dark:text-zinc-200 dark:[color-scheme:dark]"
                  >
                    <option value="all" className="bg-white text-zinc-950 dark:bg-[#141719] dark:text-zinc-100">
                      Où ?
                    </option>
                    {locationList.map((loc) => (
                      <option
                        key={loc}
                        value={loc}
                        className="bg-white text-zinc-950 dark:bg-[#141719] dark:text-zinc-100"
                      >
                        {loc}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 h-4 w-4 text-zinc-400"
                    aria-hidden="true"
                  />
                </div>

                {/* Submit CTA */}
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-[#1B787B] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#166366] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 dark:bg-[#76dcb4] dark:text-[#07110d] dark:hover:bg-[#66cfa6]"
                >
                  Rechercher
                </button>
              </div>
            </form>

            {/* Subtle quick specialty chips or recent searches */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
              {recentSearches.length > 0 ? (
                <>
                  <span className="text-zinc-400 dark:text-zinc-500">Récent :</span>
                  {recentSearches.slice(0, 4).map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => applySearch({ ...filters, q: term })}
                      className="rounded-full border border-zinc-200 bg-zinc-50/80 px-3 py-1 text-zinc-600 transition-colors hover:border-[#1B787B]/50 hover:text-[#1B787B] dark:border-zinc-800 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-[#76dcb4]/50 dark:hover:text-[#76dcb4]"
                    >
                      {term}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <span className="text-zinc-400 dark:text-zinc-500">Suggestions :</span>
                  {MEDICAL_SPECIALTIES.slice(0, 4).map((sp) => (
                    <button
                      key={sp.slug}
                      type="button"
                      onClick={() => applySearch({ ...filters, specialite: sp.label })}
                      className="rounded-full border border-zinc-200 bg-zinc-50/80 px-3 py-1 text-zinc-600 transition-colors hover:border-[#1B787B]/50 hover:text-[#1B787B] dark:border-zinc-800 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-[#76dcb4]/50 dark:hover:text-[#76dcb4]"
                    >
                      {sp.label}
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* 4 Key Value Pillars — Modern tonal squircle badges */}
            <div className="mt-16 grid w-full grid-cols-2 gap-x-6 gap-y-8 sm:gap-x-8 lg:mt-20 lg:grid-cols-4">
              {HIGHLIGHTS.map(({ icon: Icon, title }) => (
                <div key={title} className="group flex flex-col items-center gap-3.5 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#1B787B]/15 bg-[#1B787B]/[0.08] text-[#1B787B] shadow-sm backdrop-blur-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[#1B787B]/35 group-hover:bg-[#1B787B] group-hover:text-white group-hover:shadow-[0_12px_28px_-12px_rgba(27,120,123,0.55)] dark:border-[#76dcb4]/20 dark:bg-[#76dcb4]/[0.08] dark:text-[#76dcb4] dark:group-hover:border-[#76dcb4]/45 dark:group-hover:bg-[#76dcb4] dark:group-hover:text-[#07110d]">
                    <Icon className="h-6 w-6" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <p className="max-w-[190px] text-sm font-medium leading-snug text-zinc-700 transition-colors group-hover:text-zinc-950 dark:text-zinc-300 dark:group-hover:text-white">
                    {title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      ) : (
        /* RESULTS VIEW — Revealed only after searching */
        <motion.div
          key="search-results"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.25, ease: motionEase }}
        >
          {/* Compact Search Bar Header */}
          <section className="border-b border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-[#0e1113]">
            <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1B787B] hover:text-[#1B787B] dark:border-zinc-800 dark:bg-[#141719] dark:text-zinc-300 dark:hover:border-[#76dcb4] dark:hover:text-[#76dcb4]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Nouvelle recherche
                </button>

                {nextRdv && (
                  <Link
                    to="/patient/rendez-vous"
                    className="inline-flex items-center gap-2 rounded-full bg-[#1B787B]/10 px-3.5 py-1.5 text-xs font-medium text-[#135658] hover:bg-[#1B787B]/15 dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1B787B] dark:bg-[#76dcb4]" aria-hidden="true" />
                    Prochain RDV : {formatDateFr(nextRdv.dateRdv)} · {formatTimeShort(nextRdv.heureDebut)}
                  </Link>
                )}
              </div>

              <PatientSearchBar
                filters={filters}
                onChange={(next) => {
                  setFilters(next);
                  syncUrl(next);
                }}
                onSubmit={applySearch}
                specialties={catalog?.specialites}
                locations={catalog?.communes}
                compact
              />
            </div>
          </section>

          {/* Results Content */}
          <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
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
                    className={`border-b-2 pb-3 text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-[#1B787B] font-semibold text-zinc-950 dark:border-[#76dcb4] dark:text-white'
                        : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pb-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span>Trier par</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Trier les résultats"
                  className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-900 focus:border-[#1B787B] focus:outline-none dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-100 dark:[color-scheme:dark]"
                >
                  <option value="pertinence">Pertinence</option>
                  <option value="disponibilite">Prochaine disponibilité</option>
                  <option value="tarif-asc">Tarif croissant</option>
                </select>
              </div>
            </div>

            {catalogLoading ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-64 rounded-2xl" />
                ))}
              </div>
            ) : (
              <div className="space-y-10">
                {(activeTab === 'tous' || activeTab === 'medecins') && (
                  <section aria-labelledby="heading-medecins" className="space-y-4">
                    <h2 id="heading-medecins" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                      Médecins ({filteredDoctors.length})
                    </h2>
                    {filteredDoctors.length === 0 ? (
                      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-[#111113]">
                        <p className="text-sm font-medium">Aucun praticien ne correspond à votre recherche.</p>
                        <button
                          type="button"
                          onClick={handleResetAll}
                          className="rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium hover:border-zinc-400 dark:border-zinc-800"
                        >
                          Réinitialiser la recherche
                        </button>
                      </div>
                    ) : (
                      <div className="grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {filteredDoctors.map((doctor) => (
                          <PatientDoctorCard key={doctor.id} doctor={doctor} />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {(activeTab === 'tous' || activeTab === 'cliniques') && (
                  <section aria-labelledby="heading-cliniques" className="space-y-4">
                    <h2 id="heading-cliniques" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                      Cliniques et cabinets ({filteredClinics.length})
                    </h2>
                    {filteredClinics.length === 0 ? (
                      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-[#111113]">
                        <p className="text-sm font-medium">Aucun établissement trouvé</p>
                        <p className="mt-1 text-xs text-zinc-500">Modifiez le type d’établissement ou la commune.</p>
                      </div>
                    ) : (
                      <div className="grid auto-rows-fr grid-cols-1 gap-5 lg:grid-cols-2">
                        {filteredClinics.map((clinic) => (
                          <PatientClinicCard key={clinic.slug} clinic={clinic} />
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
