import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Heart, MapPin, Users } from 'lucide-react';
import { PublicDiscoveryCabinet } from '../../types/api';
import { usePatientStore } from '../../stores/patientStore';
import { toast } from '../../stores/toastStore';
import { SpotlightCard } from './SpotlightCard';

interface PatientClinicCardProps {
  clinic: PublicDiscoveryCabinet;
}

export const PatientClinicCard: React.FC<PatientClinicCardProps> = ({ clinic }) => {
  const favoriteClinicSlugs = usePatientStore((s) => s.favoriteClinicSlugs);
  const toggleFavoriteClinic = usePatientStore((s) => s.toggleFavoriteClinic);
  const isFav = favoriteClinicSlugs.includes(clinic.slug);

  const handleToggleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleFavoriteClinic(clinic.slug);
    toast.info(
      added ? 'Établissement enregistré' : 'Établissement retiré',
      added ? `${clinic.nom} ajouté aux favoris.` : `${clinic.nom} retiré des favoris.`
    );
  };

  return (
    <SpotlightCard className="h-full p-5 sm:p-6">
      <div className="flex flex-1 flex-col gap-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              <span>{clinic.typeEtablissement}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" aria-hidden="true" />
                {clinic.nombrePraticiens} praticien{clinic.nombrePraticiens > 1 ? 's' : ''}
              </span>
            </div>
            <Link
              to={`/patient/cliniques/${clinic.slug}`}
              className="block text-base sm:text-[17px] font-semibold leading-snug text-zinc-950 dark:text-zinc-50 hover:text-[#1B787B] dark:hover:text-[#76dcb4] transition-colors truncate"
            >
              {clinic.nom}
            </Link>
          </div>

          <button
            type="button"
            onClick={handleToggleFav}
            aria-label={isFav ? `Retirer ${clinic.nom} des favoris` : `Ajouter ${clinic.nom} aux favoris`}
            aria-pressed={isFav}
            className={`shrink-0 rounded-lg p-1.5 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06] ${
              isFav ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
          {clinic.slogan}
        </p>

        {/* Inset metadata band (concentric radius) */}
        <div className="rounded-xl bg-zinc-50/90 p-3 dark:bg-white/[0.03] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-600 dark:text-zinc-400">
          <p className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span className="truncate">
              {clinic.adresse} · {clinic.commune}
            </span>
          </p>
          <p className="flex items-center gap-1.5 truncate">
            <Clock className="w-3.5 h-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span className="truncate">{clinic.horaires}</span>
          </p>
        </div>

        {/* Specialties tags */}
        <div className="flex flex-wrap gap-1.5">
          {clinic.specialites.slice(0, 4).map((sp) => (
            <span
              key={sp}
              className="rounded-lg bg-zinc-100/90 px-2.5 py-1 text-[11px] font-medium text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-300"
            >
              {sp}
            </span>
          ))}
        </div>
      </div>

      {/* Footer aligned to bottom baseline */}
      <div className="mt-auto pt-4 flex items-center justify-between text-xs">
        <Link
          to={`/patient/cliniques/${clinic.slug}`}
          className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          Voir la clinique
        </Link>
        <Link
          to={`/patient/reserver?cabinet=${encodeURIComponent(clinic.slug)}`}
          className="inline-flex items-center gap-1.5 font-semibold text-[#1B787B] hover:underline dark:text-[#76dcb4]"
        >
          Prendre RDV
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </SpotlightCard>
  );
};
