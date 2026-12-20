import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Heart, MapPin } from 'lucide-react';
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
    <SpotlightCard className="p-5 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {clinic.typeEtablissement} · {clinic.nombrePraticiens} praticien{clinic.nombrePraticiens > 1 ? 's' : ''}
            </span>
            <Link
              to={`/patient/cliniques/${clinic.slug}`}
              className="mt-1 block text-base font-semibold text-zinc-950 dark:text-zinc-50 hover:text-[#1B787B] dark:hover:text-[#2F8A8D] transition-colors truncate"
            >
              {clinic.nom}
            </Link>
          </div>

          <button
            type="button"
            onClick={handleToggleFav}
            aria-label={isFav ? `Retirer ${clinic.nom} des favoris` : `Ajouter ${clinic.nom} aux favoris`}
            aria-pressed={isFav}
            className={`p-1.5 rounded-lg transition-colors ${
              isFav
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current text-rose-500' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
          {clinic.slogan}
        </p>

        <div className="space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <p className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {clinic.adresse} · {clinic.commune}
            </span>
          </p>
          <p className="flex items-center gap-1.5 truncate">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{clinic.horaires}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {clinic.specialites.slice(0, 3).map((sp) => (
            <span
              key={sp}
              className="rounded-md border border-zinc-200 dark:border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-600 dark:text-zinc-300"
            >
              {sp}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs">
        <Link
          to={`/patient/cliniques/${clinic.slug}`}
          className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          Voir la clinique
        </Link>
        <Link
          to={`/patient/reserver?cabinet=${encodeURIComponent(clinic.slug)}`}
          className="inline-flex items-center gap-1 font-semibold text-[#1B787B] hover:underline dark:text-[#2F8A8D]"
        >
          Prendre RDV
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </SpotlightCard>
  );
};
