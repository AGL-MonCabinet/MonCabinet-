import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, MapPin } from 'lucide-react';
import { PublicDiscoveryDoctor } from '../../types/api';
import { formatFcfa, formatTimeShort } from '../../lib/format';
import { formatSlotDayLabel } from '../../lib/patientDiscovery';
import { usePatientStore } from '../../stores/patientStore';
import { toast } from '../../stores/toastStore';
import { SpotlightCard } from './SpotlightCard';

interface PatientDoctorCardProps {
  doctor: PublicDiscoveryDoctor;
  compact?: boolean;
}

export const PatientDoctorCard: React.FC<PatientDoctorCardProps> = ({ doctor, compact = false }) => {
  const favoriteDoctorIds = usePatientStore((s) => s.favoriteDoctorIds);
  const toggleFavoriteDoctor = usePatientStore((s) => s.toggleFavoriteDoctor);
  const isFav = favoriteDoctorIds.includes(doctor.id);
  const visibleSlots = doctor.prochainsCreneaux
    .filter((s) => s.placesRestantes > 0 && s.statut === 'OUVERT')
    .slice(0, compact ? 3 : 4);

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
    <SpotlightCard className="p-5 flex flex-col justify-between">
      <div className="space-y-4">
        {/* Identity */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start min-w-0">
            <div className="min-w-0">
              <Link
                to={`/patient/medecins/${doctor.id}`}
                className="block text-base font-semibold text-zinc-950 dark:text-zinc-50 hover:text-[#1B787B] dark:hover:text-[#2F8A8D] transition-colors truncate"
              >
                {doctor.nomComplet}
              </Link>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <span>{doctor.specialite}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleFav}
            aria-label={isFav ? `Retirer ${doctor.nomComplet} des favoris` : `Ajouter ${doctor.nomComplet} aux favoris`}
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

        {/* Clinic, location & price */}
        <div className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
          <Link
            to={`/patient/cliniques/${doctor.cabinetSlug}`}
            className="block font-medium text-zinc-800 dark:text-zinc-200 hover:underline truncate"
          >
            {doctor.cabinetNom}
          </Link>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
              {doctor.commune}
            </span>
            <span className="font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100 shrink-0">
              {formatFcfa(doctor.tarifConsultationFcfa)}
            </span>
          </div>
        </div>

        {/* Slots */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>Prochains créneaux</span>
            {visibleSlots[0] && (
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {formatSlotDayLabel(visibleSlots[0].dateCreneau)}
              </span>
            )}
          </div>

          {visibleSlots.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {visibleSlots.map((slot) => (
                <Link
                  key={slot.id}
                  to={`/patient/reserver?cabinet=${encodeURIComponent(doctor.cabinetSlug)}&praticienId=${doctor.id}&slotId=${slot.id}`}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 py-1.5 px-2 text-center font-mono text-xs tabular-nums text-zinc-800 dark:text-zinc-200 hover:border-[#1B787B] hover:text-[#1B787B] dark:hover:border-[#2F8A8D] dark:hover:text-[#2F8A8D] transition-colors"
                >
                  {formatTimeShort(slot.heureDebut)}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Voir la fiche pour les disponibilités
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs">
        <Link
          to={`/patient/medecins/${doctor.id}`}
          className="font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          Voir le profil
        </Link>
        <Link
          to={`/patient/reserver?cabinet=${encodeURIComponent(doctor.cabinetSlug)}&praticienId=${doctor.id}`}
          className="inline-flex items-center gap-1 font-semibold text-[#1B787B] hover:underline dark:text-[#2F8A8D]"
        >
          Prendre RDV
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </SpotlightCard>
  );
};
