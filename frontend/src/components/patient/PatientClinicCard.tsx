import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Clock, Heart, MapPin, Users } from 'lucide-react';
import { PublicDiscoveryCabinet } from '../../types/api';
import { usePatientStore } from '../../stores/patientStore';
import { toast } from '../../stores/toastStore';
import { SpotlightCard } from './SpotlightCard';

interface PatientClinicCardProps {
  clinic: PublicDiscoveryCabinet;
}

/**
 * React Bits SpotlightCard — Compact top-cover editorial card for clinics/cabinets.
 * Clearly distinct from the horizontal split practitioner card.
 */
export const PatientClinicCard: React.FC<PatientClinicCardProps> = ({ clinic }) => {
  const favoriteClinicSlugs = usePatientStore((s) => s.favoriteClinicSlugs);
  const toggleFavoriteClinic = usePatientStore((s) => s.toggleFavoriteClinic);
  const [imgFailed, setImgFailed] = useState(false);

  const isFav = favoriteClinicSlugs.includes(clinic.slug);
  const showLogo = Boolean(clinic.logoUrl) && !imgFailed;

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
    <SpotlightCard className="h-full p-2">
      <div className="flex h-full flex-col">
        {/* Top: Compact cover banner (image or simple building icon) */}
        <Link
          to={`/patient/cliniques/${clinic.slug}`}
          aria-label={`Voir la fiche de ${clinic.nom}`}
          className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800/80 dark:text-zinc-500"
        >
          {showLogo ? (
            <img
              src={clinic.logoUrl!}
              alt={clinic.nom}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Building2 className="h-10 w-10" strokeWidth={1.5} aria-hidden="true" />
          )}

          {/* Subtle legibility gradient only when a real image is shown */}
          {showLogo && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15"
            />
          )}

          {/* Floating type badge */}
          <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
            {clinic.typeEtablissement}
          </span>

          {/* Floating favorite toggle */}
          <button
            type="button"
            onClick={handleToggleFav}
            aria-label={isFav ? `Retirer ${clinic.nom} des favoris` : `Ajouter ${clinic.nom} aux favoris`}
            aria-pressed={isFav}
            className={`absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/35 backdrop-blur-md transition-colors hover:bg-black/55 ${
              isFav ? 'text-rose-400' : 'text-white/90'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          {/* Bottom-left practitioner count pill */}
          <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-zinc-900 backdrop-blur-sm dark:bg-[#0e1011]/85 dark:text-zinc-100">
            <Users className="h-3 w-3 text-[#1B787B] dark:text-[#76dcb4]" aria-hidden="true" />
            {clinic.nombrePraticiens} praticien{clinic.nombrePraticiens > 1 ? 's' : ''}
          </span>
        </Link>

        {/* Bottom: Compact info stack */}
        <div className="flex flex-1 flex-col gap-2 px-2 pb-1.5 pt-3">
          <div className="space-y-0.5">
            <Link
              to={`/patient/cliniques/${clinic.slug}`}
              className="block truncate text-sm font-semibold leading-snug text-zinc-950 transition-colors hover:text-[#1B787B] dark:text-zinc-50 dark:hover:text-[#76dcb4]"
            >
              {clinic.nom}
            </Link>
            <p className="flex items-center gap-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{clinic.adresse} · {clinic.commune}</span>
            </p>
            <p className="flex items-center gap-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{clinic.horaires}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-1">
            {clinic.specialites.slice(0, 3).map((sp) => (
              <span
                key={sp}
                className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-300"
              >
                {sp}
              </span>
            ))}
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] dark:border-white/[0.06]">
            <Link
              to={`/patient/cliniques/${clinic.slug}`}
              className="font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            >
              Voir la clinique
            </Link>
            <Link
              to={`/patient/reserver?cabinet=${encodeURIComponent(clinic.slug)}`}
              className="inline-flex items-center gap-1 font-semibold text-[#1B787B] hover:underline dark:text-[#76dcb4]"
            >
              Prendre RDV
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
};
