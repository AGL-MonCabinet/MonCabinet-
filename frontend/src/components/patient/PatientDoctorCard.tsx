import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, MapPin, UserRound } from 'lucide-react';
import { PublicDiscoveryDoctor } from '../../types/api';
import { formatFcfa, formatTimeShort } from '../../lib/format';
import { formatSlotDayLabel } from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { normalizeAvatarKey, useAvatarStore } from '../../stores/avatarStore';
import { toast } from '../../stores/toastStore';
import { SpotlightCard } from './SpotlightCard';

interface PatientDoctorCardProps {
  doctor: PublicDiscoveryDoctor & { photoUrl?: string | null };
  compact?: boolean;
  featured?: boolean;
}

/**
 * Compact horizontal split layout for practitioners.
 * Clearly distinct from the top-cover clinic card.
 */
export const PatientDoctorCard: React.FC<PatientDoctorCardProps> = ({
  doctor,
  featured = false,
}) => {
  const favoriteDoctorIds = usePatientStore((s) => s.favoriteDoctorIds);
  const toggleFavoriteDoctor = usePatientStore((s) => s.toggleFavoriteDoctor);
  const savedPhoto = useAvatarStore((s) => {
    const key = normalizeAvatarKey(doctor.id);
    return key ? s.photos?.[key] : undefined;
  });
  const [imgFailed, setImgFailed] = useState(false);

  const isFav = favoriteDoctorIds.includes(doctor.id);
  const photoSrc = doctor.photoUrl || savedPhoto || null;
  const showPhoto = Boolean(photoSrc) && !imgFailed;

  const visibleSlots = doctor.prochainsCreneaux
    .filter((s) => s.placesRestantes > 0 && s.statut === 'OUVERT')
    .slice(0, featured ? 4 : 3);

  const handleToggleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleFavoriteDoctor(doctor.id);
    toast.info(
      added ? 'Ajouté aux favoris' : 'Retiré des favoris',
      added ? `${doctor.nomComplet} enregistré.` : `${doctor.nomComplet} retiré.`
    );
  };

  return (
    <SpotlightCard className="h-full p-2.5">
      <div className="flex h-full gap-3">
        {/* Left: Compact portrait image / default medical illustration */}
        <Link
          to={`/patient/medecins/${doctor.id}`}
          aria-label={`Voir le profil de ${doctor.nomComplet}`}
          className="relative flex w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800/80 dark:text-zinc-500 sm:w-[98px]"
        >
          {showPhoto ? (
            <img
              src={photoSrc!}
              alt={doctor.nomComplet}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <UserRound className="h-10 w-10" strokeWidth={1.5} aria-hidden="true" />
          )}
        </Link>

        {/* Right: Compact practitioner info + quick slots */}
        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pr-0.5">
          <div className="space-y-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/patient/medecins/${doctor.id}`}
                  className="block truncate text-sm font-semibold leading-snug text-zinc-950 transition-colors hover:text-[#1B787B] dark:text-zinc-50 dark:hover:text-[#76dcb4]"
                >
                  {doctor.nomComplet}
                </Link>
                <p className="truncate text-[11px] font-medium text-[#1B787B] dark:text-[#76dcb4]">
                  {doctor.specialite}
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleFav}
                aria-label={isFav ? `Retirer ${doctor.nomComplet} des favoris` : `Ajouter ${doctor.nomComplet} aux favoris`}
                aria-pressed={isFav}
                className={`-mr-1 -mt-0.5 shrink-0 rounded-lg p-1 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06] ${
                  isFav ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <Link
              to={`/patient/cliniques/${doctor.cabinetSlug}`}
              className="block truncate text-[11px] text-zinc-500 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200"
            >
              {doctor.cabinetNom}
            </Link>

            <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-zinc-400" aria-hidden="true" />
                <span className="truncate">{doctor.commune}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatFcfa(doctor.tarifConsultationFcfa)}
              </span>
            </div>
          </div>

          {/* Inline compact slots */}
          <div className="mt-2.5 space-y-1.5">
            {visibleSlots.length > 0 ? (
              <>
                <div className="flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500">
                  <span>Créneaux</span>
                  <span className="font-medium text-zinc-600 dark:text-zinc-300">
                    {formatSlotDayLabel(visibleSlots[0].dateCreneau)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {visibleSlots.map((slot) => (
                    <Link
                      key={slot.id}
                      to={`/patient/reserver?cabinet=${encodeURIComponent(doctor.cabinetSlug)}&praticienId=${doctor.id}&slotId=${slot.id}`}
                      className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-1 font-mono text-[11px] font-medium tabular-nums text-zinc-800 transition-colors hover:border-[#1B787B] hover:bg-[#1B787B]/[0.06] hover:text-[#1B787B] dark:border-white/[0.08] dark:bg-[#17191b] dark:text-zinc-200 dark:hover:border-[#76dcb4] dark:hover:bg-[#76dcb4]/10 dark:hover:text-[#76dcb4]"
                    >
                      {formatTimeShort(slot.heureDebut)}
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Voir les disponibilités
              </p>
            )}
          </div>

          {/* Minimal footer row */}
          <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] dark:border-white/[0.06]">
            <Link
              to={`/patient/medecins/${doctor.id}`}
              className="font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            >
              Profil
            </Link>
            <Link
              to={`/patient/reserver?cabinet=${encodeURIComponent(doctor.cabinetSlug)}&praticienId=${doctor.id}`}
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
