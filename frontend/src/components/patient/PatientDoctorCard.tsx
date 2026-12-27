import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, MapPin } from 'lucide-react';
import { PublicDiscoveryDoctor } from '../../types/api';
import { formatFcfa, formatTimeShort } from '../../lib/format';
import { formatSlotDayLabel } from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { toast } from '../../stores/toastStore';
import { SpotlightCard } from './SpotlightCard';
import { UserAvatar } from '../ui/UserAvatar';

interface PatientDoctorCardProps {
  doctor: PublicDiscoveryDoctor;
  compact?: boolean;
  featured?: boolean;
}

export const PatientDoctorCard: React.FC<PatientDoctorCardProps> = ({
  doctor,
  compact = false,
  featured = false,
}) => {
  const favoriteDoctorIds = usePatientStore((s) => s.favoriteDoctorIds);
  const toggleFavoriteDoctor = usePatientStore((s) => s.toggleFavoriteDoctor);
  const isFav = favoriteDoctorIds.includes(doctor.id);
  const visibleSlots = doctor.prochainsCreneaux
    .filter((s) => s.placesRestantes > 0 && s.statut === 'OUVERT')
    .slice(0, featured ? 6 : compact ? 3 : 4);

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
    <SpotlightCard className={`h-full ${featured ? 'p-6' : 'p-5'}`}>
      <div className="flex flex-1 flex-col gap-4">
        {/* Identity & Favorite */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <UserAvatar id={doctor.id} name={doctor.nomComplet} size={featured ? 'lg' : 'md'} />
            <div className="min-w-0">
              <Link
                to={`/patient/medecins/${doctor.id}`}
                className={`block font-semibold text-zinc-950 dark:text-zinc-50 hover:text-[#1B787B] dark:hover:text-[#76dcb4] transition-colors truncate ${
                  featured ? 'text-lg leading-tight' : 'text-[15px] leading-snug'
                }`}
              >
                {doctor.nomComplet}
              </Link>
              <p className="mt-0.5 text-xs font-medium text-[#1B787B] dark:text-[#76dcb4] truncate">
                {doctor.specialite}
              </p>
              <Link
                to={`/patient/cliniques/${doctor.cabinetSlug}`}
                className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:underline truncate"
              >
                {doctor.cabinetNom}
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleFav}
            aria-label={isFav ? `Retirer ${doctor.nomComplet} des favoris` : `Ajouter ${doctor.nomComplet} aux favoris`}
            aria-pressed={isFav}
            className={`shrink-0 rounded-lg p-1.5 transition-colors hover:bg-zinc-100 dark:hover:bg-white/[0.06] ${
              isFav ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>

        {/* Location & Fee (grouped by proximity, no redundant divider) */}
        <div className="flex items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
            <span className="truncate">{doctor.commune}</span>
          </span>
          <span className="shrink-0 font-mono tabular-nums text-[12px] font-semibold text-zinc-900 dark:text-zinc-100">
            {formatFcfa(doctor.tarifConsultationFcfa)}
          </span>
        </div>

        {/* Inset Slot Tray (concentric radius: card 16px - inset ~12px -> rounded-xl) */}
        <div className="rounded-xl bg-zinc-50/90 p-3 dark:bg-white/[0.03] space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-zinc-500 dark:text-zinc-400">Prochains créneaux</span>
            {visibleSlots[0] && (
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {formatSlotDayLabel(visibleSlots[0].dateCreneau)}
              </span>
            )}
          </div>

          {visibleSlots.length > 0 ? (
            <div className={`grid gap-1.5 ${featured ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3 sm:grid-cols-4'}`}>
              {visibleSlots.map((slot) => (
                <Link
                  key={slot.id}
                  to={`/patient/reserver?cabinet=${encodeURIComponent(doctor.cabinetSlug)}&praticienId=${doctor.id}&slotId=${slot.id}`}
                  className="rounded-lg border border-zinc-200/80 bg-white py-1.5 px-2 text-center font-mono text-xs tabular-nums text-zinc-800 transition-colors hover:border-[#1B787B] hover:bg-[#1B787B]/[0.06] hover:text-[#1B787B] dark:border-white/[0.08] dark:bg-[#171719] dark:text-zinc-200 dark:hover:border-[#76dcb4] dark:hover:bg-[#76dcb4]/10 dark:hover:text-[#76dcb4]"
                >
                  {formatTimeShort(slot.heureDebut)}
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-1 text-xs text-zinc-500 dark:text-zinc-400">
              Voir la fiche pour les disponibilités
            </p>
          )}
        </div>
      </div>

      {/* Footer aligned to bottom baseline */}
      <div className="mt-auto pt-4 flex items-center justify-between text-xs">
        <Link
          to={`/patient/medecins/${doctor.id}`}
          className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          Voir le profil
        </Link>
        <Link
          to={`/patient/reserver?cabinet=${encodeURIComponent(doctor.cabinetSlug)}&praticienId=${doctor.id}`}
          className="inline-flex items-center gap-1.5 font-semibold text-[#1B787B] hover:underline dark:text-[#76dcb4]"
        >
          Prendre RDV
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </SpotlightCard>
  );
};
