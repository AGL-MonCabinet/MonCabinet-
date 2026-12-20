import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Moon,
  RefreshCw,
  Sun,
  Sunset,
} from 'lucide-react';
import { CreneauPublic } from '../../types/api';
import { addDaysIso, formatDateFr, formatTimeShort, todayIso } from '../../lib/format';
import { formatSlotDayLabel } from '../../lib/patientDiscovery';
import {
  createDemoMedicalSlots,
  getAvailableDates,
  getStartOfWeekIso,
  getWeekDates,
  groupSlotsByPeriod,
  isPastDate,
  isSlotAvailable,
  OpeningHours,
  SlotPeriod,
} from '../../lib/medicalSlots';
import { Skeleton } from '../ui/DataFeedback';

export interface MedicalSlotPickerProps {
  slots: CreneauPublic[];
  selectedDate: string;
  selectedSlotId: number | null;
  onDateChange: (date: string) => void;
  onSlotChange: (slotId: number | null) => void;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  demoMode?: boolean;
  openHours?: OpeningHours;
}

const PERIOD_ICONS: Record<SlotPeriod, React.ComponentType<{ className?: string }>> = {
  morning: Sun,
  afternoon: Sunset,
  evening: Moon,
};

export const MedicalSlotPicker: React.FC<MedicalSlotPickerProps> = ({
  slots,
  selectedDate,
  selectedSlotId,
  onDateChange,
  onSlotChange,
  loading = false,
  error,
  onRetry,
  demoMode = false,
  openHours = [],
}) => {
  const reduceMotion = useReducedMotion();
  const now = useMemo(() => new Date(), []);
  const effectiveSlots = useMemo(
    () => (demoMode ? createDemoMedicalSlots() : slots),
    [demoMode, slots]
  );
  const availableDates = useMemo(
    () => getAvailableDates(effectiveSlots, now, openHours),
    [effectiveSlots, now, openHours]
  );
  const currentDate =
    selectedDate && availableDates.includes(selectedDate)
      ? selectedDate
      : availableDates[0] || '';
  const [weekStart, setWeekStart] = useState(() => getStartOfWeekIso(currentDate || todayIso()));

  useEffect(() => {
    if (selectedDate !== currentDate && availableDates.length > 0) {
      onDateChange(availableDates[0]);
      onSlotChange(null);
    }
  }, [availableDates, currentDate, onDateChange, onSlotChange, selectedDate]);

  useEffect(() => {
    if (currentDate) {
      setWeekStart(getStartOfWeekIso(currentDate));
    }
  }, [currentDate]);

  const weekDates = useMemo(() => getWeekDates(weekStart), [weekStart]);
  const availableDateSet = useMemo(() => new Set(availableDates), [availableDates]);
  const daySlots = useMemo(
    () =>
      effectiveSlots
        .filter((slot) => slot.dateCreneau === currentDate)
        .sort((a, b) => a.heureDebut.localeCompare(b.heureDebut)),
    [currentDate, effectiveSlots]
  );
  const slotGroups = useMemo(() => groupSlotsByPeriod(daySlots), [daySlots]);
  const selectedSlot = daySlots.find((slot) => slot.id === selectedSlotId);
  const today = todayIso();
  const currentWeekStart = getStartOfWeekIso(today);
  const canGoPrevious = weekStart > currentWeekStart;

  const weekLabel = useMemo(() => {
    const first = new Date(`${weekDates[0]}T00:00:00`);
    const last = new Date(`${weekDates[6]}T00:00:00`);
    const formatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
    return `${formatter.format(first)} – ${formatter.format(last)} ${last.getFullYear()}`;
  }, [weekDates]);

  const handleDateChange = (date: string) => {
    onDateChange(date);
    onSlotChange(null);
  };

  if (loading) {
    return <Skeleton className="h-96 rounded-2xl" />;
  }

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm dark:border-red-900/60 dark:bg-red-950/30">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <p className="font-semibold text-red-900 dark:text-red-200">Impossible de charger les créneaux</p>
            <p className="mt-1 text-red-700 dark:text-red-300">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/40"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Réessayer
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1B787B] dark:text-[#65B8BA]">
            Choisissez votre créneau
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Horaires disponibles en temps réel
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekStart((week) => addDaysIso(week, -7))}
            disabled={!canGoPrevious}
            aria-label="Semaine précédente"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 disabled:cursor-not-allowed disabled:opacity-40 hover:border-[#1B787B] dark:border-zinc-800 dark:text-zinc-300"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[140px] text-center text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            {weekLabel}
          </span>
          <button
            type="button"
            onClick={() => setWeekStart((week) => addDaysIso(week, 7))}
            aria-label="Semaine suivante"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:border-[#1B787B] dark:border-zinc-800 dark:text-zinc-300"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div role="group" aria-label="Jours disponibles" className="grid min-w-[560px] grid-cols-7 gap-2">
          {weekDates.map((date) => {
            const available = availableDateSet.has(date);
            const selected = date === currentDate;
            const isToday = date === today;
            const past = isPastDate(date, today);
            const disabled = past || !available;
            const dateObject = new Date(`${date}T00:00:00`);
            const dayName = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(dateObject);

            return (
              <button
                key={date}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => handleDateChange(date)}
                className={`relative rounded-xl border px-2 py-3 text-center transition-all ${
                  selected
                    ? 'border-[#1B787B] bg-[#1B787B] text-white shadow-sm'
                    : disabled
                      ? 'cursor-not-allowed border-zinc-100 bg-zinc-50 text-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-700'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:-translate-y-0.5 hover:border-[#1B787B] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase">{dayName}</span>
                <span className="mt-1 block text-lg font-bold tabular-nums">{dateObject.getDate()}</span>
                <span className="mt-1 block text-[9px] opacity-75">{isToday ? 'Aujourd’hui' : formatSlotDayLabel(date)}</span>
                {available && !selected && (
                  <span className="absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentDate}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          {daySlots.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-5 text-center dark:border-zinc-700">
              <Clock3 className="mx-auto h-5 w-5 text-zinc-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold">Aucun créneau pour cette date</p>
              <p className="mt-1 text-xs text-zinc-500">Choisissez un autre jour dans le calendrier.</p>
            </div>
          ) : slotGroups.every((group) => group.slots.every((slot) => !isSlotAvailable(slot, now, openHours))) ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-5 text-center dark:border-zinc-700">
              <Clock3 className="mx-auto h-5 w-5 text-zinc-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold">Tous les créneaux sont réservés</p>
              <p className="mt-1 text-xs text-zinc-500">Sélectionnez une autre date pour continuer.</p>
            </div>
          ) : (
            slotGroups.map((group) => {
              const PeriodIcon = PERIOD_ICONS[group.period];
              return (
                <section key={group.period} aria-labelledby={`period-${group.period}`}>
                  <div className="mb-2 flex items-center gap-2">
                    <PeriodIcon className="h-4 w-4 text-[#1B787B]" aria-hidden="true" />
                    <h3 id={`period-${group.period}`} className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      {group.label}
                    </h3>
                    <span className="text-[10px] text-zinc-400">{group.description}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {group.slots.map((slot) => {
                      const available = isSlotAvailable(slot, now, openHours);
                      const selected = selectedSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={!available}
                          aria-pressed={selected}
                          onClick={() => onSlotChange(slot.id)}
                          className={`rounded-xl px-3 py-3 font-mono text-xs font-semibold tabular-nums transition-all ${
                            selected
                              ? 'border border-[#1B787B] bg-[#1B787B] text-white shadow-sm'
                              : available
                                ? 'border border-zinc-200 bg-white text-zinc-700 hover:-translate-y-0.5 hover:border-[#1B787B] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
                                : 'cursor-not-allowed border border-zinc-100 bg-zinc-100 text-zinc-400 line-through dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-600'
                          }`}
                        >
                          {formatTimeShort(slot.heureDebut)}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </motion.div>
      </AnimatePresence>

      {selectedSlot && (
        <motion.div
          layout
          aria-live="polite"
          className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm dark:border-emerald-900/60 dark:bg-emerald-950/30"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B787B] text-white">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Créneau choisi</p>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">
              {formatDateFr(selectedSlot.dateCreneau)} à {formatTimeShort(selectedSlot.heureDebut)}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
};
