import { CreneauPublic } from '../types/api';
import { addDaysIso, todayIso } from './format';

export type SlotPeriod = 'morning' | 'afternoon' | 'evening';

export type OpeningHours = number[][];

export type SlotPeriodGroup = {
  period: SlotPeriod;
  label: string;
  description: string;
  slots: CreneauPublic[];
};

const PERIOD_LABELS: Record<SlotPeriod, { label: string; description: string }> = {
  morning: { label: 'Matin', description: 'Avant midi' },
  afternoon: { label: 'Après-midi', description: 'De 12h à 18h' },
  evening: { label: 'Soir', description: 'Après 18h' },
};

export function getStartOfWeekIso(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const offset = date.getDay() === 0 ? -6 : 1 - date.getDay();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getWeekDates(weekStartIso: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysIso(weekStartIso, index));
}

export function isPastDate(isoDate: string, today = todayIso()): boolean {
  return isoDate < today;
}

export function getSlotPeriod(time: string): SlotPeriod {
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function getOpeningHoursForDate(openHours: OpeningHours, isoDate: string): number[] | null {
  if (openHours.length === 1) return openHours[0];
  if (openHours.length === 2) {
    const [year, month, day] = isoDate.split('-').map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay();
    return openHours[dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0];
  }
  if (openHours.length === 7) {
    const [year, month, day] = isoDate.split('-').map(Number);
    return openHours[new Date(year, month - 1, day).getDay()];
  }
  return null;
}

export function isWithinOpeningHours(
  slot: CreneauPublic,
  openHours: OpeningHours
): boolean {
  if (openHours.length === 0) return true;
  const hours = getOpeningHoursForDate(openHours, slot.dateCreneau);
  if (!hours || hours.length < 2 || hours[0] === hours[1]) return false;

  const toMinutes = (time: string) => {
    const [hour, minute] = time.slice(0, 5).split(':').map(Number);
    return hour * 60 + minute;
  };
  const openMinutes = Math.round(hours[0] * 60);
  const closeMinutes = Math.round(hours[1] * 60);
  const startMinutes = toMinutes(slot.heureDebut);
  const endMinutes = toMinutes(slot.heureFin);

  return startMinutes >= openMinutes && endMinutes <= closeMinutes;
}

export function isSlotAvailable(
  slot: CreneauPublic,
  now = new Date(),
  openHours: OpeningHours = []
): boolean {
  if (slot.statut !== 'OUVERT' || slot.placesRestantes <= 0) return false;
  const slotDate = new Date(`${slot.dateCreneau}T${slot.heureDebut.slice(0, 5)}:00`);
  if (Number.isNaN(slotDate.getTime()) || slotDate.getTime() <= now.getTime()) return false;
  return isWithinOpeningHours(slot, openHours);
}

export function getAvailableDates(
  slots: CreneauPublic[],
  now = new Date(),
  openHours: OpeningHours = []
): string[] {
  return Array.from(
    new Set(
      slots
        .filter((slot) => isSlotAvailable(slot, now, openHours))
        .map((slot) => slot.dateCreneau)
    )
  ).sort();
}

export function groupSlotsByPeriod(slots: CreneauPublic[]): SlotPeriodGroup[] {
  const grouped: Record<SlotPeriod, CreneauPublic[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };

  slots.forEach((slot) => grouped[getSlotPeriod(slot.heureDebut)].push(slot));

  return (Object.keys(grouped) as SlotPeriod[])
    .filter((period) => grouped[period].length > 0)
    .map((period) => ({
      period,
      ...PERIOD_LABELS[period],
      slots: grouped[period].sort((a, b) => a.heureDebut.localeCompare(b.heureDebut)),
    }));
}

export function createDemoMedicalSlots(baseDate = todayIso()): CreneauPublic[] {
  const practitioners = [
    { id: 3, nom: 'Dr Aminata Diallo' },
  ];
  const times = [
    ['08:30', '09:00'],
    ['09:30', '10:00'],
    ['11:00', '11:30'],
    ['13:30', '14:00'],
    ['15:00', '15:30'],
    ['18:30', '19:00'],
  ];

  return Array.from({ length: 7 }, (_, dayIndex) => {
    const dateCreneau = addDaysIso(baseDate, dayIndex);
    return times.map(([heureDebut, heureFin], slotIndex) => {
      const unavailable = dayIndex === 1 && slotIndex === 2;
      const complete = dayIndex === 3 && slotIndex === 4;
      return {
        id: dayIndex * 100 + slotIndex + 1,
        praticienId: practitioners[0].id,
        praticienNom: practitioners[0].nom,
        dateCreneau,
        heureDebut,
        heureFin,
        quota: 1,
        placesReservees: unavailable || complete ? 1 : 0,
        placesRestantes: unavailable || complete ? 0 : 1,
        statut: unavailable || complete ? 'COMPLET' : 'OUVERT',
      } satisfies CreneauPublic;
    });
  }).flat();
}
