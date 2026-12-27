import React from 'react';
import { ChevronDown, MapPin, RotateCcw, Search, X } from 'lucide-react';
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
  variant?: 'default' | 'hero';
}

export const PatientSearchBar: React.FC<PatientSearchBarProps> = ({
  filters,
  onChange,
  onSubmit,
  specialties,
  locations,
  compact = false,
  showExtendedFilters = true,
  variant = 'default',
}) => {
  const isHero = variant === 'hero';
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

  const heroSelectClass =
    'h-9 appearance-none rounded-full border border-white/20 bg-white/[0.11] pl-3.5 pr-8 text-xs font-medium text-white backdrop-blur-md transition-colors hover:border-white/35 hover:bg-white/[0.18] focus:border-white/60 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer';
  const defaultSelectClass =
    'h-9 appearance-none rounded-full border border-zinc-200 bg-white pl-3.5 pr-8 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 focus:border-[#1B787B] focus:outline-none focus:ring-2 focus:ring-[#1B787B]/15 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-300 dark:hover:border-zinc-700 dark:focus:border-[#76dcb4] cursor-pointer';
  const optionClass = 'bg-white text-zinc-950 dark:bg-[#111618] dark:text-zinc-100';

  return (
    <div className="w-full space-y-3.5">
      {/* Main Search Capsule (concentric: outer rounded-2xl + p-1.5 -> inner CTA rounded-xl) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(filters);
        }}
        role="search"
        aria-label="Rechercher un médecin, une spécialité ou une clinique"
        className={`rounded-2xl border bg-white p-1.5 transition-shadow dark:bg-[#111113] ${
          isHero
            ? 'border-white/25 shadow-[0_20px_50px_-20px_rgba(4,24,26,0.55)] dark:border-white/15'
            : 'border-zinc-200 shadow-sm focus-within:border-[#1B787B]/50 focus-within:shadow-md dark:border-zinc-800'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center">
          {/* Query input */}
          <div className={`flex-1 flex items-center gap-3 px-3.5 ${compact ? 'py-2' : 'py-2.5'}`}>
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
                className="p-1 rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span
            aria-hidden="true"
            className="hidden h-7 w-px bg-zinc-200 dark:bg-zinc-800 md:block"
          />

          {/* Location select */}
          <div className={`relative flex items-center gap-2 px-3.5 md:w-64 border-t border-zinc-100 dark:border-zinc-800 md:border-t-0 ${compact ? 'py-2' : 'py-2.5'}`}>
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
            <select
              value={filters.localisation}
              onChange={(e) => onChange({ ...filters, localisation: e.target.value })}
              aria-label="Localisation"
              className="w-full appearance-none bg-transparent pr-6 text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none cursor-pointer dark:[color-scheme:dark]"
            >
              <option value="all" className={optionClass}>
                Toutes les communes
              </option>
              {locationList.map((loc) => (
                <option key={loc} value={loc} className={optionClass}>
                  {loc}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3.5 h-4 w-4 text-zinc-400"
              aria-hidden="true"
            />
          </div>

          {/* Primary CTA (concentric rounded-xl inside rounded-2xl p-1.5) */}
          <button
            type="submit"
            className={`w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B787B] hover:bg-[#166366] text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B787B] focus-visible:ring-offset-2 ${
              compact ? 'px-5 py-2.5' : 'px-6 py-3'
            }`}
          >
            Rechercher
          </button>
        </div>
      </form>

      {/* Secondary Filter Pills (unified frosted glass on hero) */}
      {showExtendedFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={filters.specialite}
              onChange={(e) => {
                const next = { ...filters, specialite: e.target.value };
                onChange(next);
                onSubmit(next);
              }}
              aria-label="Filtrer par spécialité"
              className={isHero ? heroSelectClass : defaultSelectClass}
            >
              <option value="all" className={optionClass}>
                Spécialité : Toutes
              </option>
              {specialtyList.map((sp) => (
                <option key={sp} value={sp} className={optionClass}>
                  {sp}
                </option>
              ))}
            </select>
            <ChevronDown
              className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
                isHero ? 'text-white/75' : 'text-zinc-400'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <select
              value={filters.disponibilite}
              onChange={(e) => {
                const next = { ...filters, disponibilite: e.target.value };
                onChange(next);
                onSubmit(next);
              }}
              aria-label="Filtrer par disponibilité"
              className={isHero ? heroSelectClass : defaultSelectClass}
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className={optionClass}>
                  {opt.value === 'all' ? 'Disponibilité : Toutes' : opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
                isHero ? 'text-white/75' : 'text-zinc-400'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="relative">
            <select
              value={filters.type}
              onChange={(e) => {
                const next = { ...filters, type: e.target.value };
                onChange(next);
                onSubmit(next);
              }}
              aria-label="Filtrer par type d'établissement"
              className={isHero ? heroSelectClass : defaultSelectClass}
            >
              {ESTABLISHMENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className={optionClass}>
                  {opt.value === 'all' ? 'Établissement : Tous' : opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
                isHero ? 'text-white/75' : 'text-zinc-400'
              }`}
              aria-hidden="true"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                isHero
                  ? 'text-white/80 hover:bg-white/10 hover:text-white'
                  : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white'
              }`}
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
