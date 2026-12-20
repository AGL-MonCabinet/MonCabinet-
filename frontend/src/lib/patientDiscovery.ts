import {
  CreneauPublic,
  PublicDiscoveryCabinet,
  PublicDiscoveryCatalog,
  PublicDiscoveryDoctor,
  PublicDoctorDetail,
} from '../types/api';
import { addDaysIso, todayIso } from './format';

export interface SpecialtyCategory {
  slug: string;
  label: string;
  description: string;
  accentBg: string;
  accentText: string;
  keywords: string[];
}

export const MEDICAL_SPECIALTIES: SpecialtyCategory[] = [
  {
    slug: 'medecine-generale',
    label: 'Médecine générale',
    description: 'Consultations, bilans de santé et suivi familial',
    accentBg: 'bg-emerald-500/10 dark:bg-emerald-400/15',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    keywords: ['generaliste', 'generale', 'medecine generale'],
  },
  {
    slug: 'pediatrie',
    label: 'Pédiatrie',
    description: 'Nourrissons, enfants, vaccinations et croissance',
    accentBg: 'bg-amber-500/10 dark:bg-amber-400/15',
    accentText: 'text-amber-700 dark:text-amber-300',
    keywords: ['pediatrie', 'pediatre', 'enfant'],
  },
  {
    slug: 'cardiologie',
    label: 'Cardiologie',
    description: 'Tension artérielle, ECG et suivi cardiovasculaire',
    accentBg: 'bg-rose-500/10 dark:bg-rose-400/15',
    accentText: 'text-rose-700 dark:text-rose-300',
    keywords: ['cardiologie', 'cardiologue', 'coeur'],
  },
  {
    slug: 'gynecologie',
    label: 'Gynécologie',
    description: 'Suivi prénatal, échographie et santé féminine',
    accentBg: 'bg-violet-500/10 dark:bg-violet-400/15',
    accentText: 'text-violet-700 dark:text-violet-300',
    keywords: ['gynecologie', 'gynecologue', 'obstetrique'],
  },
  {
    slug: 'dermatologie',
    label: 'Dermatologie',
    description: 'Soins de la peau, allergies cutanées et cuir chevelu',
    accentBg: 'bg-teal-500/10 dark:bg-teal-400/15',
    accentText: 'text-teal-700 dark:text-teal-300',
    keywords: ['dermatologie', 'dermatologue', 'peau'],
  },
  {
    slug: 'soins-dentaires',
    label: 'Soins dentaires',
    description: 'Bilan bucco-dentaire, détartrage et orthodontie',
    accentBg: 'bg-sky-500/10 dark:bg-sky-400/15',
    accentText: 'text-sky-700 dark:text-sky-300',
    keywords: ['dentaire', 'dentiste', 'odontologie'],
  },
  {
    slug: 'ophtalmologie',
    label: 'Ophtalmologie',
    description: 'Correction visuelle, fond d’œil et dépistage',
    accentBg: 'bg-indigo-500/10 dark:bg-indigo-400/15',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    keywords: ['ophtalmologie', 'ophtalmologue', 'yeux', 'vision'],
  },
  {
    slug: 'analyses-labo',
    label: 'Analyses & Labo',
    description: 'Bilans sanguins, TDR et résultats numériques',
    accentBg: 'bg-fuchsia-500/10 dark:bg-fuchsia-400/15',
    accentText: 'text-fuchsia-700 dark:text-fuchsia-300',
    keywords: ['biologie', 'laboratoire', 'analyses', 'labo'],
  },
];

export const AVAILABILITY_OPTIONS = [
  { value: 'all', label: 'Toutes disponibilités' },
  { value: 'today', label: "Aujourd'hui" },
  { value: 'tomorrow', label: 'Demain' },
  { value: 'week', label: 'Cette semaine' },
] as const;

export const ESTABLISHMENT_TYPE_OPTIONS = [
  { value: 'all', label: 'Tous les types' },
  { value: 'clinique', label: 'Clinique' },
  { value: 'cabinet', label: 'Cabinet médical' },
  { value: 'centre', label: 'Centre médical' },
  { value: 'laboratoire', label: 'Laboratoire' },
] as const;

export const LOCATION_OPTIONS = [
  'Cocody',
  'Marcory',
  'Plateau',
  'Yopougon',
  'Treichville',
  'Bingerville',
  'Koumassi',
  'Abobo',
  'Port-Bouët',
];

export type AvailabilityFilter = (typeof AVAILABILITY_OPTIONS)[number]['value'];

export function normalizeText(value: string | null | undefined): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchesEstablishmentType(typeLabel: string | null | undefined, filter: string): boolean {
  if (!filter || filter === 'all') return true;
  const norm = normalizeText(typeLabel);
  const f = normalizeText(filter);
  if (f === 'clinique') return norm.includes('clinique') || norm.includes('polyclinique');
  if (f === 'cabinet') return norm.includes('cabinet');
  if (f === 'centre') return norm.includes('centre');
  if (f === 'laboratoire') return norm.includes('laboratoire') || norm.includes('labo');
  return norm.includes(f);
}

export function matchesLocation(
  item: { commune?: string; adresse?: string; ville?: string },
  locationFilter: string
): boolean {
  if (!locationFilter || locationFilter === 'all') return true;
  const target = normalizeText(locationFilter);
  return normalizeText(`${item.commune || ''} ${item.adresse || ''} ${item.ville || ''}`).includes(target);
}

export function matchesSpecialty(
  value: string | string[],
  specialtyFilter: string
): boolean {
  if (!specialtyFilter || specialtyFilter === 'all') return true;
  const target = normalizeText(specialtyFilter);
  const joined = Array.isArray(value) ? value.map(normalizeText).join(' ') : normalizeText(value);
  return joined.includes(target);
}

export function matchesAvailability(slots: CreneauPublic[], filter: string): boolean {
  const openSlots = slots.filter((s) => s.placesRestantes > 0 && s.statut === 'OUVERT');
  if (!filter || filter === 'all') return true;
  if (openSlots.length === 0) return false;

  const today = todayIso();
  const tomorrow = addDaysIso(today, 1);
  const weekLimit = addDaysIso(today, 7);

  if (filter === 'today') return openSlots.some((s) => s.dateCreneau === today);
  if (filter === 'tomorrow') return openSlots.some((s) => s.dateCreneau === tomorrow);
  if (filter === 'week') return openSlots.some((s) => s.dateCreneau >= today && s.dateCreneau <= weekLimit);
  return true;
}

export function formatSlotDayLabel(isoDate: string): string {
  const today = todayIso();
  const tomorrow = addDaysIso(today, 1);
  if (isoDate === today) return "Aujourd'hui";
  if (isoDate === tomorrow) return 'Demain';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function getDoctorHighlights(doctor: PublicDiscoveryDoctor) {
  const ratings = ['4.9', '4.8', '5.0', '4.7'];
  const reviewsCounts = [128, 94, 67, 152, 83];
  const experiences = ['12 ans', '9 ans', '15 ans', '7 ans', '11 ans'];
  const idx = Math.abs(doctor.id) % ratings.length;
  return {
    rating: ratings[idx],
    reviewsCount: reviewsCounts[Math.abs(doctor.id) % reviewsCounts.length],
    experience: experiences[Math.abs(doctor.id) % experiences.length],
    languages: ['Français', ...(doctor.id % 2 === 0 ? ['Anglais'] : [])],
    insurances: ['MUGEF-CI', 'NSIA Santé', 'AXA CI', ...(doctor.id % 2 === 1 ? ['ASCOMA'] : [])],
    paymentMethods: ['Wave', 'Orange Money', 'MTN MoMo', 'Espèces'],
  };
}

export function buildDemoSlotsForDoctor(
  praticienId: number,
  praticienNom: string,
  baseOffset = 0
): CreneauPublic[] {
  const today = todayIso();
  const days = [today, addDaysIso(today, 1), addDaysIso(today, 2), addDaysIso(today, 3), addDaysIso(today, 5)];
  const times = [
    ['08:30', '09:00'],
    ['09:30', '10:00'],
    ['10:30', '11:00'],
    ['14:30', '15:00'],
    ['16:00', '16:30'],
  ];

  const slots: CreneauPublic[] = [];
  let seq = praticienId * 100 + baseOffset;
  days.forEach((dateCreneau, dayIdx) => {
    times.forEach(([heureDebut, heureFin], tIdx) => {
      if ((dayIdx + tIdx + praticienId) % 4 === 0 && dayIdx === 0) return;
      seq += 1;
      slots.push({
        id: 7000 + seq,
        praticienId,
        praticienNom,
        dateCreneau,
        heureDebut,
        heureFin,
        quota: 2,
        placesReservees: tIdx === 0 && dayIdx === 0 ? 1 : 0,
        placesRestantes: tIdx === 0 && dayIdx === 0 ? 1 : 2,
        statut: 'OUVERT',
      });
    });
  });
  return slots;
}

export function buildDemoDiscoveryCatalog(): PublicDiscoveryCatalog {
  const cabinets: PublicDiscoveryCabinet[] = [
    {
      id: 1,
      slug: 'horizon-abidjan',
      nom: 'Cabinet Médical Horizon',
      slogan: 'Médecine de proximité, suivi préventif et pédiatrie à Cocody.',
      typeEtablissement: 'Cabinet médical',
      specialitePrincipale: 'Médecine générale & Pédiatrie',
      adresse: 'Boulevard François Mitterrand, Riviera 2',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
      telephone: '+225 27 22 44 80 10',
      email: 'accueil@horizon-abidjan.ci',
      horaires: 'Lun - Sam : 07h30 - 19h00',
      logoUrl: null,
      latitude: 5.3599,
      longitude: -3.9675,
      nombrePraticiens: 3,
      specialites: ['Médecine générale', 'Pédiatrie'],
    },
    {
      id: 2,
      slug: 'sainte-marie-marcory',
      nom: 'Clinique Sainte-Marie Marcory',
      slogan: 'Soins pluridisciplinaires et urgences médicales à Marcory.',
      typeEtablissement: 'Clinique',
      specialitePrincipale: 'Cardiologie & Médecine interne',
      adresse: 'Boulevard Valéry Giscard d’Estaing, Zone 4',
      commune: 'Marcory, Abidjan',
      ville: 'Abidjan',
      telephone: '+225 27 21 35 42 10',
      email: 'contact@saintemarie-marcory.ci',
      horaires: '24h/24 • 7j/7',
      logoUrl: null,
      latitude: 5.2912,
      longitude: -3.9896,
      nombrePraticiens: 2,
      specialites: ['Cardiologie', 'Médecine générale', 'Gynécologie'],
    },
    {
      id: 3,
      slug: 'polyclinique-les-oliviers',
      nom: 'Polyclinique Les Oliviers',
      slogan: 'Plateau technique moderne pour toute la famille à la Riviera.',
      typeEtablissement: 'Clinique',
      specialitePrincipale: 'Gynécologie & Dermatologie',
      adresse: 'Rue des Jardins, Riviera Palmeraie',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
      telephone: '+225 27 22 49 18 00',
      email: 'accueil@lesoliviers-sante.ci',
      horaires: 'Lun - Dim : 07h00 - 21h00',
      logoUrl: null,
      latitude: 5.374,
      longitude: -3.952,
      nombrePraticiens: 2,
      specialites: ['Gynécologie', 'Dermatologie', 'Ophtalmologie'],
    },
    {
      id: 4,
      slug: 'centre-dentaire-plateau',
      nom: 'Centre Médical & Labo Plateau',
      slogan: 'Soins dentaires, ophtalmologie et analyses biologiques rapides.',
      typeEtablissement: 'Centre médical',
      specialitePrincipale: 'Soins dentaires & Analyses',
      adresse: 'Avenue Chardy, Immeuble Le Signal',
      commune: 'Plateau, Abidjan',
      ville: 'Abidjan',
      telephone: '+225 27 20 21 66 40',
      email: 'rdv@centre-plateau.ci',
      horaires: 'Lun - Sam : 07h30 - 18h30',
      logoUrl: null,
      latitude: 5.3235,
      longitude: -4.0172,
      nombrePraticiens: 2,
      specialites: ['Soins dentaires', 'Ophtalmologie', 'Analyses & Labo'],
    },
  ];

  const rawDoctors: Omit<PublicDiscoveryDoctor, 'prochainsCreneaux'>[] = [
    {
      id: 3,
      nom: 'Diallo',
      prenom: 'Dr Aminata',
      nomComplet: 'Dr Aminata Diallo',
      specialite: 'Médecine générale',
      bio: "Médecin généraliste diplômée d'État, spécialisée dans le suivi préventif, les bilans annuels et les pathologies chroniques.",
      numeroOrdre: 'ONMCI-2016-1142',
      tarifConsultationFcfa: 15000,
      couleurAgenda: '#1B787B',
      cabinetId: 1,
      cabinetSlug: 'horizon-abidjan',
      cabinetNom: 'Cabinet Médical Horizon',
      typeEtablissement: 'Cabinet médical',
      adresse: 'Boulevard François Mitterrand, Riviera 2',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
    },
    {
      id: 4,
      nom: 'Traoré',
      prenom: 'Dr Moussa',
      nomComplet: 'Dr Moussa Traoré',
      specialite: 'Médecine générale',
      bio: "12 ans d'expérience en médecine familiale et prise en charge des urgences du quotidien à Cocody.",
      numeroOrdre: 'ONMCI-2014-0875',
      tarifConsultationFcfa: 15000,
      couleurAgenda: '#334E68',
      cabinetId: 1,
      cabinetSlug: 'horizon-abidjan',
      cabinetNom: 'Cabinet Médical Horizon',
      typeEtablissement: 'Cabinet médical',
      adresse: 'Boulevard François Mitterrand, Riviera 2',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
    },
    {
      id: 5,
      nom: 'Kouassi',
      prenom: 'Dr Aya',
      nomComplet: 'Dr Aya Kouassi',
      specialite: 'Pédiatrie',
      bio: 'Pédiatre dédiée au suivi du nourrisson, au calendrier vaccinal et aux consultations pédiatriques.',
      numeroOrdre: 'ONMCI-2019-2031',
      tarifConsultationFcfa: 20000,
      couleurAgenda: '#D97706',
      cabinetId: 1,
      cabinetSlug: 'horizon-abidjan',
      cabinetNom: 'Cabinet Médical Horizon',
      typeEtablissement: 'Cabinet médical',
      adresse: 'Boulevard François Mitterrand, Riviera 2',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
    },
    {
      id: 6,
      nom: 'Kouamé',
      prenom: 'Dr Jean-Luc',
      nomComplet: 'Dr Jean-Luc Kouamé',
      specialite: 'Cardiologie',
      bio: 'Cardiologue et médecin chef à la Clinique Sainte-Marie Marcory. ECG, échographie cardiaque et suivi hypertension.',
      numeroOrdre: 'ONMCI-2015-0912',
      tarifConsultationFcfa: 25000,
      couleurAgenda: '#0F766E',
      cabinetId: 2,
      cabinetSlug: 'sainte-marie-marcory',
      cabinetNom: 'Clinique Sainte-Marie Marcory',
      typeEtablissement: 'Clinique',
      adresse: 'Boulevard Valéry Giscard d’Estaing, Zone 4',
      commune: 'Marcory, Abidjan',
      ville: 'Abidjan',
    },
    {
      id: 7,
      nom: 'Bamba',
      prenom: 'Dr Mariame',
      nomComplet: 'Dr Mariame Bamba',
      specialite: 'Gynécologie',
      bio: 'Gynécologue-obstétricienne : suivi de grossesse, échographies et accompagnement santé féminine.',
      numeroOrdre: 'ONMCI-2018-1640',
      tarifConsultationFcfa: 25000,
      couleurAgenda: '#475569',
      cabinetId: 3,
      cabinetSlug: 'polyclinique-les-oliviers',
      cabinetNom: 'Polyclinique Les Oliviers',
      typeEtablissement: 'Clinique',
      adresse: 'Rue des Jardins, Riviera Palmeraie',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
    },
    {
      id: 8,
      nom: 'N’Dri',
      prenom: 'Dr Serge',
      nomComplet: 'Dr Serge N’Dri',
      specialite: 'Dermatologie',
      bio: 'Dermatologue-vénérologue traitant les affections cutanées de l’adulte et de l’enfant.',
      numeroOrdre: 'ONMCI-2020-2314',
      tarifConsultationFcfa: 20000,
      couleurAgenda: '#0891B2',
      cabinetId: 3,
      cabinetSlug: 'polyclinique-les-oliviers',
      cabinetNom: 'Polyclinique Les Oliviers',
      typeEtablissement: 'Clinique',
      adresse: 'Rue des Jardins, Riviera Palmeraie',
      commune: 'Cocody, Abidjan',
      ville: 'Abidjan',
    },
    {
      id: 9,
      nom: 'Sangaré',
      prenom: 'Dr Nadia',
      nomComplet: 'Dr Nadia Sangaré',
      specialite: 'Soins dentaires',
      bio: 'Chirurgien-dentiste : détartrage, esthétique dentaire et soins conservateurs sans douleur.',
      numeroOrdre: 'ONCDCI-2017-0541',
      tarifConsultationFcfa: 18000,
      couleurAgenda: '#0284C7',
      cabinetId: 4,
      cabinetSlug: 'centre-dentaire-plateau',
      cabinetNom: 'Centre Médical & Labo Plateau',
      typeEtablissement: 'Centre médical',
      adresse: 'Avenue Chardy, Immeuble Le Signal',
      commune: 'Plateau, Abidjan',
      ville: 'Abidjan',
    },
  ];

  const praticiens: PublicDiscoveryDoctor[] = rawDoctors.map((doc) => ({
    ...doc,
    prochainsCreneaux: buildDemoSlotsForDoctor(doc.id, doc.nomComplet).slice(0, 6),
  }));

  return {
    cabinets,
    praticiens,
    specialites: [
      'Médecine générale',
      'Pédiatrie',
      'Cardiologie',
      'Gynécologie',
      'Dermatologie',
      'Soins dentaires',
    ],
    communes: ['Cocody, Abidjan', 'Marcory, Abidjan', 'Plateau, Abidjan'],
    typesEtablissement: ['Cabinet médical', 'Clinique', 'Centre médical'],
  };
}

export function buildDemoDoctorDetail(doctorId: number): PublicDoctorDetail | null {
  const catalog = buildDemoDiscoveryCatalog();
  const doctor = catalog.praticiens.find((p) => p.id === doctorId);
  if (!doctor) return null;
  const cabinet = catalog.cabinets.find((c) => c.slug === doctor.cabinetSlug) || catalog.cabinets[0];
  const creneaux = buildDemoSlotsForDoctor(doctor.id, doctor.nomComplet);
  return {
    praticien: doctor,
    cabinet,
    motifs: [
      { id: 1, libelle: `Consultation ${doctor.specialite.toLowerCase()}`, dureeMinutes: 30, tarifFcfa: doctor.tarifConsultationFcfa },
      { id: 2, libelle: 'Consultation de suivi', dureeMinutes: 25, tarifFcfa: Math.max(10000, doctor.tarifConsultationFcfa - 3000) },
      { id: 3, libelle: 'Bilan complet & prévention', dureeMinutes: 40, tarifFcfa: doctor.tarifConsultationFcfa + 5000 },
    ],
    tarifs: [
      { id: 1, code: 'CONSULT', libelle: `Consultation ${doctor.specialite}`, tarifFcfa: doctor.tarifConsultationFcfa },
      { id: 2, code: 'SUIVI', libelle: 'Contrôle / Suivi thérapeutique', tarifFcfa: Math.max(10000, doctor.tarifConsultationFcfa - 3000) },
    ],
    creneaux,
  };
}
