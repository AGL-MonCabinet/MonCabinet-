import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck,
  ChevronRight,
  CircleCheck,
  Clock,
  FileText,
  MapPin,
  RotateCcw,
  Search,
  Wallet,
} from 'lucide-react';
import heroCaregiver from '../../assets/landing-patient-caregiver.png';
import heroDoctorMan from '../../assets/landing-patient-doctor-man.png';
import heroDoctorWoman from '../../assets/landing-patient-doctor-woman.png';
import medicalDoctorPhoto from '../../assets/pexels-4989174.jpg';
import medicalNursePhoto from '../../assets/pexels-6097756.jpg';
import medicalPatientPhoto from '../../assets/pexels-6097797.jpg';
import medicalConsultationPhoto from '../../assets/pexels-6303655.jpg';
import { ScrollReveal } from '../../components/ui/ScrollReveal';
import { FaqAccordion, type FaqItem } from '../../components/public/FaqAccordion';
import { AccordionGallery } from '../../components/public/AccordionGallery';
import { PatientJourneyShowcase } from '../../components/public/PatientJourneyShowcase';
import { SpotlightCard } from '../../components/patient/SpotlightCard';
import type { PatientSearchFilters } from '../../components/patient/PatientSearchBar';
import { PatientDoctorCard } from '../../components/patient/PatientDoctorCard';
import { PatientClinicCard } from '../../components/patient/PatientClinicCard';
import { Skeleton } from '../../components/ui/DataFeedback';
import { apiFetch } from '../../lib/api';
import { formatDateFr, formatTimeShort } from '../../lib/format';
import {
  MEDICAL_SPECIALTIES,
  matchesAvailability,
  matchesEstablishmentType,
  matchesLocation,
  matchesSpecialty,
  normalizeText,
} from '../../lib/patientDiscovery';
import { useAuthStore } from '../../stores/authStore';
import { usePatientStore } from '../../stores/patientStore';
import type { PatientAdminDetail, PublicDiscoveryCatalog } from '../../types/api';

type ViewTab = 'tous' | 'medecins' | 'cliniques';
type SortOption = 'pertinence' | 'disponibilite' | 'tarif-asc';

const EMPTY_FILTERS: PatientSearchFilters = {
  q: '',
  localisation: 'all',
  specialite: 'all',
  disponibilite: 'all',
  type: 'all',
};

const EstablishmentMapExplorer = React.lazy(() =>
  import('../../components/public/EstablishmentMapExplorer').then((module) => ({
    default: module.EstablishmentMapExplorer,
  }))
);

const INFO_ITEMS = [
  {
    icon: Clock,
    title: "Horaires d'ouverture",
    lines: ['Lun – Sam : 07h30 – 20h00', 'Dimanche : 09h00 – 14h00'],
  },
  {
    icon: MapPin,
    title: 'Établissements à Abidjan',
    lines: ['Partenaires approuvés et publiés', 'Positions vérifiées sur la carte'],
    to: '#etablissements-partenaires',
  },
  {
    icon: CalendarCheck,
    title: 'Prendre Rendez-vous',
    lines: ['Réservation en ligne simple', 'Confirmation SMS immédiate'],
    to: '/reserver',
  },
];

const SPECIALTY_GALLERY_ITEMS = [
  {
    image: medicalDoctorPhoto,
    label: 'Médecine générale',
    alt: 'Médecin travaillant sur un ordinateur portable',
  },
  {
    image: medicalNursePhoto,
    label: 'Soins infirmiers',
    alt: 'Infirmière en consultation',
  },
  {
    image: medicalPatientPhoto,
    label: 'Pédiatrie',
    alt: 'Professionnelle de santé avec une patiente',
  },
  {
    image: medicalConsultationPhoto,
    label: 'Consultation',
    alt: 'Médecin échangeant avec une patiente',
  },
  {
    image: heroDoctorWoman,
    label: 'Cardiologie',
    alt: 'Médecin souriante avec stéthoscope',
  },
];

const WHY_CHOOSE = [
  'Praticiens qualifiés et inscrits à l’Ordre des Médecins (CNOMCI)',
  'Prise de rendez-vous en ligne avec rappels SMS automatiques',
  'Ordonnances PDF signées accessibles 24h/24 dans votre Espace Patient',
  'Tiers-payant MUGEF-CI, NSIA, AXA et paiement Wave / Orange Money',
  'Protection stricte des données de santé conforme à la Loi 2013-450',
];

const PATIENT_FAQ: FaqItem[] = [
  {
    question: 'Faut-il créer un compte pour prendre rendez-vous ?',
    answer:
      'Oui, la création d’un espace patient sécurisé permet de suivre vos rendez-vous, recevoir les rappels SMS et retrouver vos ordonnances PDF en ligne.',
  },
  {
    question: 'Comment déplacer ou annuler un rendez-vous ?',
    answer:
      'Connectez-vous à votre Espace Patient, ouvrez la rubrique « Mes rendez-vous » puis sélectionnez le créneau concerné pour le modifier ou l’annuler.',
  },
  {
    question: 'Mes données médicales sont-elles confidentielles ?',
    answer:
      'Oui. Seuls les praticiens qui assurent votre suivi accèdent à votre dossier médical, et chaque consultation est journalisée conformément à la loi n° 2013-450.',
  },
  {
    question: 'Quels moyens de paiement sont acceptés en cabinet ?',
    answer:
      'Selon l’établissement partenaire, vous pouvez régler en Espèces, Wave, Orange Money, MTN MoMo ou Carte bancaire, avec prise en charge tiers-payant lorsque disponible.',
  },
];

const HERO_PEOPLE = [
  {
    src: heroCaregiver,
    alt: 'Infirmière souriante serrant dans ses bras une patiente âgée',
  },
  {
    src: heroDoctorWoman,
    alt: 'Médecin souriante avec stéthoscope',
  },
  {
    src: heroDoctorMan,
    alt: 'Médecin souriant tenant une tablette',
  },
] as const;

const HERO_INTERVAL_MS = 10_000;
const HERO_TRANSITION_SECONDS = 0.6;

function SmartPhoto({
  src,
  alt,
  fallbackLabel,
  className,
}: {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#1B787B] to-[#2F8A8D] font-display text-2xl font-bold text-white ${className ?? ''}`}
      >
        {fallbackLabel}
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} loading="lazy" />;
}

export const LandingPatientsPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isPatient = Boolean(user?.roles.includes('PATIENT'));
  const recentSearches = usePatientStore((s) => s.recentSearches);
  const addRecentSearch = usePatientStore((s) => s.addRecentSearch);
  const reduceMotion = useReducedMotion();
  const resultsRef = useRef<HTMLElement>(null);

  const [filters, setFilters] = useState<PatientSearchFilters>(EMPTY_FILTERS);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>('tous');
  const [sortBy, setSortBy] = useState<SortOption>('pertinence');
  const [heroIndex, setHeroIndex] = useState(0);

  const { data: catalog, isLoading: catalogLoading } = useQuery({
    queryKey: ['public-discovery'],
    queryFn: () => apiFetch<PublicDiscoveryCatalog>('/api/public/discovery'),
    enabled: hasSearched || isPatient,
  });

  const { data: patientSpace } = useQuery({
    queryKey: ['patient-space'],
    queryFn: () => apiFetch<PatientAdminDetail>('/api/patient/mon-espace'),
    enabled: isPatient,
    retry: false,
  });

  const nextRdv = useMemo(() => {
    const list = patientSpace?.rendezVous || [];
    return list.find((r) => r.statut === 'PLANIFIE' || r.statut === 'ARRIVE' || r.statut === 'EN_RETARD');
  }, [patientSpace]);

  useEffect(() => {
    if (reduceMotion) return;

    const interval = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % HERO_PEOPLE.length);
    }, HERO_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [reduceMotion]);

  const activeHero = HERO_PEOPLE[heroIndex];

  const applySearch = (nextFilters: PatientSearchFilters, shouldScroll = true) => {
    if (nextFilters.q.trim()) {
      addRecentSearch(nextFilters.q.trim());
    }
    setFilters(nextFilters);
    setHasSearched(true);
    if (shouldScroll) {
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applySearch(filters, true);
  };

  const handleResetSearch = () => {
    setFilters(EMPTY_FILTERS);
    setActiveTab('tous');
    setSortBy('pertinence');
    setHasSearched(false);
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

  return (
    <div className="bg-white text-[#10264a] dark:bg-dark-surface dark:text-dark-text-primary">
      {/* 1. HERO (Full-bleed teal band with unified search bar) */}
      <section className="relative overflow-hidden rounded-b-[48px] bg-[#1B787B] text-white dark:bg-[#113133]">
        <ScrollReveal className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-32 sm:px-6 lg:min-h-[500px] lg:grid-cols-12 lg:px-8 lg:pb-24 lg:pt-32">
          <div className="pb-10 lg:col-span-7 lg:pb-16">
            <h1 className="font-display text-3xl font-semibold leading-[1.14] tracking-[-0.02em] sm:text-4xl lg:text-[46px]">
              <span className="text-white/80">Des soins attentifs pour votre </span>
              <span className="text-white">santé</span>
            </h1>

            {/* Unified search bar */}
            <form
              onSubmit={handleSearch}
              role="search"
              aria-label="Rechercher un médecin ou un établissement"
              className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 text-[#17231F] shadow-float sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-1.5"
            >
              <label className="flex flex-1 items-center gap-2.5 px-4 py-2.5 sm:py-2 min-w-0">
                <Search className="h-4 w-4 shrink-0 text-[#54615C]" strokeWidth={1.8} aria-hidden="true" />
                <span className="sr-only">Nom, spécialité ou établissement</span>
                <input
                  type="text"
                  value={filters.q}
                  onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                  placeholder="Nom, spécialité, établissement…"
                  className="w-full min-w-0 bg-transparent text-sm text-[#17231F] placeholder:text-[#718078] focus:outline-none"
                />
              </label>

              <span aria-hidden="true" className="hidden h-7 w-px bg-[#E5EAE7] sm:block" />

              <label className="flex items-center gap-2.5 border-t border-[#E5EAE7] px-4 py-2.5 sm:w-48 sm:border-t-0 sm:py-2 min-w-0">
                <MapPin className="h-4 w-4 shrink-0 text-[#54615C]" strokeWidth={1.8} aria-hidden="true" />
                <span className="sr-only">Commune ou ville</span>
                <input
                  type="text"
                  value={filters.localisation === 'all' ? '' : filters.localisation}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, localisation: e.target.value.trim() ? e.target.value : 'all' }))
                  }
                  placeholder="Où ?"
                  className="w-full min-w-0 bg-transparent text-sm text-[#17231F] placeholder:text-[#718078] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0F2A36] px-6 text-sm font-medium text-white transition-colors hover:bg-[#163B4B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3FD9] focus-visible:ring-offset-2 sm:rounded-full"
              >
                <span>Rechercher</span>
                <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </form>

            {/* Quick suggestions / recent searches for logged-in patients */}
            {isPatient && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/75">
                <span>{recentSearches.length > 0 ? 'Récent :' : 'Suggestions :'}</span>
                {(recentSearches.length > 0
                  ? recentSearches.slice(0, 4)
                  : MEDICAL_SPECIALTIES.slice(0, 4).map((sp) => sp.label)
                ).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() =>
                      applySearch(
                        recentSearches.length > 0
                          ? { ...filters, q: term }
                          : { ...filters, specialite: term },
                        true
                      )
                    }
                    className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white transition-colors hover:bg-white/20"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile/tablet doctor cutout */}
          <div className="relative mx-auto w-full max-w-[360px] lg:hidden">
            <div
              aria-hidden="true"
              className="absolute bottom-4 left-1/2 h-[220px] w-[260px] -translate-x-1/2 rounded-[42%_58%_50%_50%/48%_44%_56%_52%] bg-[#288D90]"
            />
            <div
              aria-hidden="true"
              className="absolute bottom-14 right-2 h-24 w-24 rounded-[44%_56%_52%_48%/50%_46%_54%_50%] bg-[#5B3FD9]/90"
            />
            <div className="w-full overflow-hidden">
              <motion.img
                key={activeHero.src}
                src={activeHero.src}
                sizes="100vw"
                alt={activeHero.alt}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                transition={{ duration: reduceMotion ? 0 : HERO_TRANSITION_SECONDS, ease: 'easeInOut' }}
                className="relative z-10 mx-auto block w-full object-contain object-bottom"
              />
            </div>
          </div>

          <div className="hidden lg:col-span-5 lg:block" aria-hidden="true" />
        </ScrollReveal>

        {/* Desktop doctor cutout with clean flat brand shapes */}
        <div className="pointer-events-none absolute bottom-0 right-0 top-0 hidden w-[46%] lg:block">
          <div
            aria-hidden="true"
            className="absolute bottom-[-36px] right-[14%] h-[360px] w-[360px] rounded-[46%_54%_42%_58%/50%_42%_58%_50%] bg-[#288D90]"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-[90px] right-[5%] h-[132px] w-[132px] rounded-[42%_58%_50%_50%/48%_44%_56%_52%] bg-[#5B3FD9]"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-[-60px] right-[2%] h-[180px] w-[180px] rounded-full bg-[#0F4F52]"
          />
          <motion.img
            key={activeHero.src}
            src={activeHero.src}
            sizes="46vw"
            alt={activeHero.alt}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            transition={{ duration: reduceMotion ? 0 : HERO_TRANSITION_SECONDS, ease: 'easeInOut' }}
            className="absolute bottom-0 right-[8%] z-10 h-[92%] max-h-[470px] w-auto object-contain object-bottom"
          />
        </div>
      </section>

      {/* NEXT APPOINTMENT CHIP — Centered below hero when patient is logged in */}
      {isPatient && nextRdv && (
        <div className="mx-auto flex max-w-7xl justify-center px-4 pt-8 pb-4 sm:px-6">
          <Link
            to="/patient/rendez-vous"
            className="group inline-flex max-w-full items-center gap-3 rounded-2xl border border-black/[0.07] bg-white p-1.5 pr-2 text-left shadow-[0_10px_30px_-14px_rgba(15,23,42,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1B787B]/35 hover:shadow-[0_16px_38px_-14px_rgba(27,120,123,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] dark:border-white/[0.1] dark:bg-[#141719] dark:shadow-[0_12px_34px_-16px_rgba(0,0,0,0.65)] dark:hover:border-[#76dcb4]/40"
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
        </div>
      )}

      {/* LIVE SEARCH RESULTS (displayed directly below hero once searched) */}
      {hasSearched && (
        <section ref={resultsRef} id="resultats-recherche" className="scroll-mt-24 bg-white py-12 dark:bg-dark-surface">
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-headline text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                Résultats de recherche
              </h2>
              <button
                type="button"
                onClick={handleResetSearch}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1B787B] hover:text-[#1B787B] dark:border-zinc-800 dark:bg-[#141719] dark:text-zinc-300 dark:hover:border-[#76dcb4] dark:hover:text-[#76dcb4]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Effacer la recherche
              </button>
            </div>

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
                    onClick={() => setActiveTab(tab.id)}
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
                  <div className="space-y-4">
                    <h3 className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                      Médecins ({filteredDoctors.length})
                    </h3>
                    {filteredDoctors.length === 0 ? (
                      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-[#111113]">
                        <p className="text-sm font-medium">Aucun praticien ne correspond à votre recherche.</p>
                        <button
                          type="button"
                          onClick={handleResetSearch}
                          className="rounded-lg border border-zinc-200 px-3.5 py-1.5 text-xs font-medium hover:border-zinc-400 dark:border-zinc-800"
                        >
                          Réinitialiser
                        </button>
                      </div>
                    ) : (
                      <div className="grid auto-rows-fr grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {filteredDoctors.map((doctor) => (
                          <PatientDoctorCard key={doctor.id} doctor={doctor} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {(activeTab === 'tous' || activeTab === 'cliniques') && (
                  <div className="space-y-4">
                    <h3 className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                      Cliniques et cabinets ({filteredClinics.length})
                    </h3>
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
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* MARKETING SECTIONS — Hidden when a patient is logged in */}
      {!isPatient && (
      <>
      {/* 2. INFOBAR */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <ScrollReveal className="grid rounded-xl border border-[#e5eae7] bg-white text-[#10264a] shadow-subtle dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface md:grid-cols-3">
          {INFO_ITEMS.map(({ icon: Icon, title, lines, to }, i) => {
            const content = (
              <div className="flex gap-4 px-7 py-6">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#1B787B] dark:text-[#2F8A8D]" strokeWidth={1.75} />
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <div className="mt-1.5 space-y-0.5 text-xs text-[#5b6b80] dark:text-dark-on-surface-variant">
                    {lines.map((l) => (
                      <p key={l}>{l}</p>
                    ))}
                  </div>
                </div>
              </div>
            );
            return (
              <div key={title} className={i > 0 ? 'border-[#e5eae7] dark:border-dark-outline-variant sm:border-l max-sm:border-t' : ''}>
                {to ? (
                  <Link to={to} className="block rounded-xl transition-colors hover:bg-[#f7f9f8] dark:hover:bg-dark-surface-container-high">
                    {content}
                  </Link>
                ) : (
                  content
                )}
              </div>
            );
          })}
        </ScrollReveal>
      </section>

      {/* 3. SERVICES GRID */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <ScrollReveal className="w-full">
        <div className="text-center">
          <p className="text-xs font-medium text-[#1B787B]">Nos spécialités</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-[#10264a] dark:text-white sm:text-4xl">
            Des soins complets pour toute la famille
          </h2>
        </div>

        <div className="mt-12">
          <AccordionGallery
            items={SPECIALTY_GALLERY_ITEMS}
            defaultIndex={2}
            expandRatio={0.52}
            trigger="hover"
            accentColor="#ffffff"
            overlayColor="#0b0b0c"
            textColor="#ffffff"
            grayscale
            showLabels
            duration={0.6}
            ease="power3.out"
            parallax={0.5}
            tilt={8}
            stagger={0.06}
            height={460}
            gap={10}
            radius={16}
            orientation="horizontal"
          />
        </div>

        </ScrollReveal>
      </section>

      {/* 4. HOW IT WORKS */}
      <section
        aria-labelledby="patient-journey-heading"
        className="border-t border-light-outline-variant bg-light-surface py-16 dark:border-dark-outline-variant dark:bg-dark-surface lg:py-20"
      >
        <ScrollReveal className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-label text-label-md text-light-primary dark:text-dark-primary">
              Parcours patient
            </p>
            <h2
              id="patient-journey-heading"
              className="mt-2 font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Votre rendez-vous en trois étapes
            </h2>
            <p className="mt-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              De la recherche d&apos;un établissement à Abidjan jusqu&apos;au suivi de vos ordonnances, chaque étape
              se fait en ligne.
            </p>
          </div>
          <PatientJourneyShowcase />
        </ScrollReveal>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="bg-white dark:bg-dark-surface">
        <ScrollReveal className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="overflow-hidden rounded-xl border border-[#e5eae7] shadow-card dark:border-dark-outline-variant">
            <SmartPhoto
              src={medicalConsultationPhoto}
              alt="Médecin en consultation avec une patiente dans un cabinet partenaire MonCabinet"
              fallbackLabel="Cabinet Médical MonCabinet"
              className="aspect-[3/2] w-full object-cover"
            />
          </div>
          <div>
            <p className="mb-3 text-xs font-medium text-[#1B787B]">
              Pourquoi nous choisir
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-[#10264a] dark:text-white sm:text-4xl">
              Votre santé entre
              <br />
              des mains sûres
            </h2>
            <ul className="mt-7 space-y-4">
              {WHY_CHOOSE.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-[#10264a]/90 dark:text-dark-text-primary">
                  <CircleCheck className="h-5 w-5 shrink-0 fill-[#1B787B] text-white" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to="/espace-patient-acces"
              className="mt-8 inline-flex h-10 items-center rounded-lg border border-[#1B787B] px-5 text-sm font-semibold text-[#1B787B] transition-colors hover:bg-[#E7F1F1] dark:border-teal-400 dark:text-teal-300 dark:hover:bg-teal-950/50"
            >
              Accéder à mon dossier
            </Link>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. PARTNER ESTABLISHMENTS MAP */}
      <React.Suspense
        fallback={
          <section className="bg-[#f6f9fb] py-16 dark:bg-dark-surface-2" aria-label="Chargement de la carte">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="h-[360px] animate-pulse rounded-2xl bg-slate-200 dark:bg-dark-surface-container sm:h-[510px]" />
            </div>
          </section>
        }
      >
        <ScrollReveal className="w-full">
          <EstablishmentMapExplorer />
        </ScrollReveal>
      </React.Suspense>

      {/* 7. PATIENT FAQ */}
      <section aria-labelledby="patient-faq-heading" className="max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
        <ScrollReveal className="w-full">
          <div className="max-w-2xl mx-auto text-center mb-10 lg:mb-14">
            <h2
              id="patient-faq-heading"
              className="text-2xl font-bold md:text-4xl md:leading-tight text-light-on-surface dark:text-dark-on-surface"
            >
              Vos questions, nos réponses
            </h2>
            <p className="mt-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Les réponses aux questions les plus fréquentes avant votre rendez-vous.
            </p>
          </div>
          <FaqAccordion items={PATIENT_FAQ} />
        </ScrollReveal>
      </section>

      <section className="border-t border-black/[0.06] bg-light-surface py-16 dark:border-white/[0.07] dark:bg-dark-surface sm:py-20">
        <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SpotlightCard className="p-5 sm:p-7 lg:p-9">
            <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)] lg:gap-12">
              {/* Concentric video frame (outer rounded-2xl p-1.5 -> inner rounded-xl) */}
              <div className="relative rounded-2xl bg-zinc-100/90 p-1.5 ring-1 ring-black/[0.06] dark:bg-white/[0.04] dark:ring-white/[0.08]">
                <div className="relative overflow-hidden rounded-xl bg-[#0e1011]">
                  <video
                    className="aspect-video w-full object-cover"
                    controls
                    muted
                    loop
                    playsInline
                    poster={medicalConsultationPhoto}
                    preload="metadata"
                  >
                    <source src="/moncabinet-presentation.mp4" type="video/mp4" />
                    Votre navigateur ne prend pas en charge la lecture vidéo.
                  </video>
                  <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#76dcb4]" aria-hidden="true" />
                    Aperçu · 0:28
                  </div>
                </div>
              </div>

              {/* Copy & Actions */}
              <div className="flex flex-col items-start space-y-5">
                <span className="inline-flex items-center rounded-full border border-[#1B787B]/20 bg-[#1B787B]/10 px-3 py-1 text-xs font-semibold text-[#1B787B] dark:border-[#76dcb4]/25 dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]">
                  Professionnels de santé
                </span>

                <div className="space-y-2.5">
                  <h2
                    className="font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-3xl sm:leading-[1.15]"
                    style={{ textWrap: 'balance' }}
                  >
                    Un espace conçu pour votre cabinet
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-[15px]">
                    Centralisez l&apos;agenda, les dossiers patients et le suivi de votre équipe dans une interface rapide et sereine.
                  </p>
                </div>

                {/* Scannable feature row */}
                <ul className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
                  {[
                    { icon: CalendarCheck, label: 'Agenda partagé en temps réel' },
                    { icon: FileText, label: 'Dossiers patients structurés' },
                    { icon: Wallet, label: 'Caisse & suivi des paiements' },
                  ].map(({ icon: Icon, label }) => (
                    <li
                      key={label}
                      className="flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1B787B]/10 text-[#1B787B] dark:bg-[#76dcb4]/10 dark:text-[#76dcb4]">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/cabinets"
                    className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1B787B] px-6 text-sm font-semibold text-white shadow-[0_8px_22px_-8px_rgba(27,120,123,0.65)] transition-all hover:-translate-y-px hover:bg-[#166366] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 dark:bg-[#76dcb4] dark:text-[#07110d] dark:shadow-[0_8px_24px_-10px_rgba(118,220,180,0.45)] dark:hover:bg-[#66cfa6]"
                  >
                    Découvrir l&apos;espace cabinet
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    to="/inscription-cabinet"
                    className="inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  >
                    Inscrire un cabinet
                  </Link>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>
      </section>
      </>
      )}
    </div>
  );
};
export default LandingPatientsPage;
