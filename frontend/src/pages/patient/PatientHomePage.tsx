import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Baby,
  Droplets,
  Eye,
  FlaskConical,
  Flower2,
  HeartPulse,
  Smile,
  Stethoscope,
} from 'lucide-react';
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
import { usePatientStore } from '../../stores/patientStore';
import { PatientAdminDetail, PublicDiscoveryCatalog } from '../../types/api';
import { PatientSearchBar, PatientSearchFilters } from '../../components/patient/PatientSearchBar';
import { PatientDoctorCard } from '../../components/patient/PatientDoctorCard';
import { PatientClinicCard } from '../../components/patient/PatientClinicCard';
import { SpotlightCard } from '../../components/patient/SpotlightCard';
import { Skeleton } from '../../components/ui/DataFeedback';

const SPECIALTY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'medecine-generale': Stethoscope,
  pediatrie: Baby,
  cardiologie: HeartPulse,
  gynecologie: Flower2,
  dermatologie: Droplets,
  'soins-dentaires': Smile,
  ophtalmologie: Eye,
  'analyses-labo': FlaskConical,
};

export const PatientHomePage: React.FC = () => {
  const recentSearches = usePatientStore((s) => s.recentSearches);
  const addRecentSearch = usePatientStore((s) => s.addRecentSearch);
  const navigate = useNavigate();

  const [filters, setFilters] = useState<PatientSearchFilters>({
    q: '',
    localisation: 'all',
    specialite: 'all',
    disponibilite: 'all',
    type: 'all',
  });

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

  const navigateToSearch = (nextFilters: PatientSearchFilters) => {
    if (nextFilters.q.trim()) {
      addRecentSearch(nextFilters.q.trim());
    }
    const params = new URLSearchParams();
    if (nextFilters.q.trim()) params.set('q', nextFilters.q.trim());
    if (nextFilters.localisation !== 'all') params.set('localisation', nextFilters.localisation);
    if (nextFilters.specialite !== 'all') params.set('specialite', nextFilters.specialite);
    if (nextFilters.disponibilite !== 'all') params.set('disponibilite', nextFilters.disponibilite);
    if (nextFilters.type !== 'all') params.set('type', nextFilters.type);
    const qs = params.toString();
    navigate(qs ? `/patient/recherche?${qs}` : '/patient/recherche');
  };

  const filteredDoctors = useMemo(() => {
    const doctors = catalog?.praticiens || [];
    const query = normalizeText(filters.q);
    return doctors.filter((doc) => {
      const searchable = normalizeText(
        `${doc.nomComplet} ${doc.specialite} ${doc.cabinetNom} ${doc.commune} ${doc.adresse} ${doc.typeEtablissement}`
      );
      return (
        (!query || searchable.includes(query)) &&
        matchesLocation(doc, filters.localisation) &&
        matchesSpecialty(doc.specialite, filters.specialite) &&
        matchesAvailability(doc.prochainsCreneaux, filters.disponibilite) &&
        matchesEstablishmentType(doc.typeEtablissement, filters.type)
      );
    });
  }, [catalog, filters]);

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

  return (
    <div>
      {/* Minimalist Search Header */}
      <section className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090B]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                Trouvez votre médecin et réservez en ligne
              </h1>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                Praticiens, spécialités médicales, cabinets et cliniques disponibles près de chez vous.
              </p>
            </div>

            {nextRdv && (
              <Link
                to="/patient/rendez-vous"
                className="inline-flex items-center gap-2 self-start text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-zinc-200 dark:border-zinc-800 rounded-lg px-3.5 py-2 transition-colors"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#1B787B]" aria-hidden="true" />
                <span>
                  Prochain RDV : <strong className="font-medium text-zinc-950 dark:text-zinc-100">{formatDateFr(nextRdv.dateRdv)}</strong> à{' '}
                  <span className="font-mono">{formatTimeShort(nextRdv.heureDebut)}</span> · {nextRdv.praticienNomComplet}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <PatientSearchBar
            filters={filters}
            onChange={setFilters}
            onSubmit={navigateToSearch}
            specialties={catalog?.specialites}
            locations={catalog?.communes}
          />

          {recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>Recherches récentes :</span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigateToSearch({ ...filters, q: term })}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        {/* Specialty Categories */}
        <section id="specialites" aria-labelledby="heading-specialites" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="heading-specialites" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
              Explorer par spécialité
            </h2>
            <Link
              to="/patient/recherche?vue=specialites"
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1"
            >
              Tout voir <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {MEDICAL_SPECIALTIES.map((sp) => {
              const Icon = SPECIALTY_ICONS[sp.slug] || Stethoscope;
              return (
                <Link key={sp.slug} to={`/patient/recherche?specialite=${encodeURIComponent(sp.label)}`} className="block">
                  <SpotlightCard className="p-4 h-full">
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-zinc-700 dark:text-zinc-300 shrink-0" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                        {sp.label}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {sp.description}
                    </p>
                  </SpotlightCard>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recommended Doctors */}
        <section aria-labelledby="heading-medecins" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="heading-medecins" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
              Médecins recommandés
            </h2>
            <Link
              to="/patient/recherche"
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1"
            >
              Tous les médecins ({filteredDoctors.length}) <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {catalogLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-8 text-center space-y-3">
              <p className="text-sm font-medium">Aucun praticien ne correspond aux filtres sélectionnés.</p>
              <button
                type="button"
                onClick={() =>
                  setFilters({ q: '', localisation: 'all', specialite: 'all', disponibilite: 'all', type: 'all' })
                }
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 px-3.5 py-1.5 text-xs font-medium hover:border-zinc-400"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDoctors.slice(0, 6).map((doctor) => (
                <PatientDoctorCard key={doctor.id} doctor={doctor} />
              ))}
            </div>
          )}
        </section>

        {/* Clinics & Cabinets */}
        <section aria-labelledby="heading-cliniques" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="heading-cliniques" className="font-headline text-xl font-semibold text-zinc-950 dark:text-zinc-50">
              Cliniques et cabinets disponibles
            </h2>
            <Link
              to="/patient/recherche?vue=cliniques"
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white inline-flex items-center gap-1"
            >
              Toutes les cliniques ({filteredClinics.length}) <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {catalogLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-52 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredClinics.slice(0, 4).map((clinic) => (
                <PatientClinicCard key={clinic.slug} clinic={clinic} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
