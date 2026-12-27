import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { usePatientStore } from '../../stores/patientStore';
import { PublicDiscoveryCatalog } from '../../types/api';
import { PatientDoctorCard } from '../../components/patient/PatientDoctorCard';
import { PatientClinicCard } from '../../components/patient/PatientClinicCard';
import { EmptyState, Skeleton } from '../../components/ui/DataFeedback';

export const PatientFavoritesPage: React.FC = () => {
  const favoriteDoctorIds = usePatientStore((s) => s.favoriteDoctorIds);
  const favoriteClinicSlugs = usePatientStore((s) => s.favoriteClinicSlugs);

  const { data: catalog, isLoading } = useQuery({
    queryKey: ['public-discovery'],
    queryFn: () => apiFetch<PublicDiscoveryCatalog>('/api/public/discovery'),
  });

  const favDoctors = useMemo(
    () => (catalog?.praticiens || []).filter((d) => favoriteDoctorIds.includes(d.id)),
    [catalog, favoriteDoctorIds]
  );

  const favClinics = useMemo(
    () => (catalog?.cabinets || []).filter((c) => favoriteClinicSlugs.includes(c.slug)),
    [catalog, favoriteClinicSlugs]
  );

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl font-semibold">Mes favoris</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Vos médecins et établissements enregistrés pour reprendre rendez-vous rapidement.
          </p>
        </div>
        <Link
          to="/patient/recherche"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3.5 py-2 text-xs font-medium hover:border-zinc-400"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          Rechercher
        </Link>
      </div>

      {favDoctors.length === 0 && favClinics.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-5 h-5" />}
          title="Aucun favori enregistré"
          description="Cliquez sur l’icône cœur d’un médecin ou d’une clinique pour le retrouver ici."
          action={
            <Link
              to="/patient/recherche"
              className="inline-flex items-center rounded-lg bg-[#1B787B] px-4 py-2 text-xs font-medium text-white"
            >
              Explorer les médecins
            </Link>
          }
        />
      ) : (
        <div className="space-y-10">
          {favDoctors.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold">Médecins ({favDoctors.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 auto-rows-fr">
                {favDoctors.map((doc) => (
                  <PatientDoctorCard key={doc.id} doctor={doc} />
                ))}
              </div>
            </section>
          )}

          {favClinics.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold">Cliniques &amp; Cabinets ({favClinics.length})</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 auto-rows-fr">
                {favClinics.map((cab) => (
                  <PatientClinicCard key={cab.slug} clinic={cab} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
