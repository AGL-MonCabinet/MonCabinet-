import React from 'react';
import { MapPin, RotateCcw, Search, X } from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  ESTABLISHMENT_TYPE_OPTIONS,
  LOCATION_OPTIONS,
  MEDICAL_SPECIALTIES,
} from '../../lib/patientDiscovery';

export interface PatientSearchFilters {
  q: string;
  localisation: string;
  specialite: string;
  disponibilite: string;
  type: string;
}

interface PatientSearchBarProps {
  filters: PatientSearchFilters;
  onChange: (next: PatientSearchFilters) => void;
  onSubmit: (filters: PatientSearchFilters) => void;
  specialties?: string[];
  locations?: string[];
  compact?: boolean;
  showExtendedFilters?: boolean;
}

export const PatientSearchBar: React.FC<PatientSearchBarProps> = ({
  filters,
  onChange,
  onSubmit,
  specialties,
  locations,
  compact = false,
  showExtendedFilters = true,
}) => {
  const specialtyList =
    specialties && specialties.length > 0
      ? Array.from(new Set([...MEDICAL_SPECIALTIES.map((s) => s.label), ...specialties]))
      : MEDICAL_SPECIALTIES.map((s) => s.label);

  const locationList =
    locations && locations.length > 0
      ? Array.from(new Set([...LOCATION_OPTIONS, ...locations]))
      : LOCATION_OPTIONS;

  const hasActiveFilters =
    Boolean(filters.q.trim()) ||
    filters.localisation !== 'all' ||
    filters.specialite !== 'all' ||
    filters.disponibilite !== 'all' ||
    filters.type !== 'all';

  const handleReset = () => {
    const reset: PatientSearchFilters = {
      q: '',
      localisation: 'all',
      specialite: 'all',
      disponibilite: 'all',
      type: 'all',
    };
    onChange(reset);
    onSubmit(reset);
  };

  return (
    <div className="w-full space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(filters);
        }}
        role="search"
        aria-label="Rechercher un médecin, une spécialité ou une clinique"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-sm overflow-hidden"
      >
        <div className="flex flex-col md:flex-row md:items-center divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800">
          {/* Query input */}
          <div className={`flex-1 flex items-center gap-3 px-4 ${compact ? 'py-2.5' : 'py-3.5'}`}>
            <Search className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => onChange({ ...filters, q: e.target.value })}
              placeholder="Médecin, spécialité, clinique ou motif..."
              aria-label="Médecin, spécialité ou clinique"
              className="w-full bg-transparent text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => onChange({ ...filters, q: '' })}
                aria-label="Effacer la recherche"
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Location select */}
          <div className={`md:w-64 flex items-center gap-2.5 px-4 ${compact ? 'py-2.5' : 'py-3.5'}`}>
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
            <select
              value={filters.localisation}
              onChange={(e) => onChange({ ...filters, localisation: e.target.value })}
              aria-label="Localisation"
              className="w-full bg-transparent text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none dark:[color-scheme:dark]"
            >
              <option value="all">Toutes les communes</option>
              {locationList.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Primary CTA */}
          <div className="p-1.5 md:pl-1.5">
            <button
              type="submit"
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B787B] hover:bg-[#166366] px-5 py-2.5 text-sm font-medium text-white transition-colors"
            >
              Rechercher
            </button>
          </div>
        </div>
      </form>

      {showExtendedFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.specialite}
            onChange={(e) => {
              const next = { ...filters, specialite: e.target.value };
              onChange(next);
              onSubmit(next);
            }}
            aria-label="Filtrer par spécialité"
            className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:border-[#1B787B] focus:outline-none dark:[color-scheme:dark]"
          >
            <option value="all">Spécialité : Toutes</option>
            {specialtyList.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={filters.disponibilite}
            onChange={(e) => {
              const next = { ...filters, disponibilite: e.target.value };
              onChange(next);
              onSubmit(next);
            }}
            aria-label="Filtrer par disponibilité"
            className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:border-[#1B787B] focus:outline-none dark:[color-scheme:dark]"
          >
            {AVAILABILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value === 'all' ? 'Disponibilité : Toutes' : opt.label}
              </option>
            ))}
          </select>

          <select
            value={filters.type}
            onChange={(e) => {
              const next = { ...filters, type: e.target.value };
              onChange(next);
              onSubmit(next);
            }}
            aria-label="Filtrer par type d'établissement"
            className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-3 text-xs font-medium text-zinc-700 dark:text-zinc-300 focus:border-[#1B787B] focus:outline-none dark:[color-scheme:dark]"
          >
            {ESTABLISHMENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value === 'all' ? 'Établissement : Tous' : opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Réinitialiser
            </button>
          )}
        </div>
      )}
    </div>
  );
};
