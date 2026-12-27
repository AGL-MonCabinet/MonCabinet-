import { DEMO_ACCESS_TOKEN, DEMO_PATIENT_ACCESS_TOKEN } from '../stores/authStore';
import type {
  AbonnementDetail,
  AuthResponse,
  AppNotification,
  CabinetDossierDetail,
  CabinetPortal,
  CabinetSummary,
  CaisseJourSummary,
  ClotureJournee,
  Consultation,
  CreneauPro,
  DashboardOverview,
  DocumentMedical,
  DossierMedicalDetail,
  EstablishmentRow,
  Facture,
  MapProfileSettings,
  MotifPublic,
  OnboardingChecklist,
  Ordonnance,
  Paiement,
  Patient,
  PatientAdminDetail,
  PlatformPayment,
  PlatformSettings,
  PublicPlatformSettings,
  PlatformStats,
  PlatformUser,
  PraticienPublic,
  PublicBookingConfirmation,
  PublicEstablishmentMapEntry,
  PublicDoctorDetail,
  RendezVous,
  Role,
  RolePermissionRow,
  SmsLogItem,
  StaffAccount,
  StatutDossierCabinet,
  SubscriptionPlan,
  SupportTicket,
  TarifPublic,
  UserProfile,
  VerificationOverview,
} from '../types/api';
import { addDaysIso, todayIso } from './format';
import { buildDemoDiscoveryCatalog, buildDemoDoctorDetail, buildDemoSlotsForDoctor } from './patientDiscovery';

export const UI_TEST_MODE_ENABLED = import.meta.env.DEV;

export const UI_TEST_PROFILES = [
  { label: 'Patient', email: 'awa@patient.ci', password: 'Patient2026!', slug: 'horizon-abidjan' },
  { label: 'Super Admin', email: 'superadmin@moncabinet.ci', password: 'SuperAdmin2026!', slug: '' },
  { label: 'Praticien', email: 'dr.diallo@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
  { label: 'Responsable', email: 'gerant@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
  { label: 'Secrétaire', email: 'secretaire@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
  { label: 'Caissière', email: 'caisse@horizon.ci', password: 'Horizon2026!', slug: 'horizon-abidjan' },
] as const;

type UiTestResult =
  | { kind: 'value'; value: unknown }
  | { kind: 'error'; status: number; code: string; message: string };

type UiTestRequest = {
  method?: string;
  body?: BodyInit | null;
};

const catalog = buildDemoDiscoveryCatalog();
const today = todayIso();
const cabinet = catalog.cabinets[0];
const publicCabinets: CabinetSummary[] = catalog.cabinets.map((item) => ({
  id: item.id,
  slug: item.slug,
  nom: item.nom,
  slogan: item.slogan,
  adresse: item.adresse,
  commune: item.commune,
  telephone: item.telephone,
  email: item.email,
  horaires: item.horaires,
  logoUrl: item.logoUrl,
  nombrePraticiens: item.nombrePraticiens,
}));
const praticiens: PraticienPublic[] = catalog.praticiens.map((item) => ({
  id: item.id,
  nom: item.nom,
  prenom: item.prenom,
  nomComplet: item.nomComplet,
  specialite: item.specialite,
  bio: item.bio,
  numeroOrdre: item.numeroOrdre,
  tarifConsultationFcfa: item.tarifConsultationFcfa,
  couleurAgenda: item.couleurAgenda,
}));

let patients: Patient[] = [
  {
    id: 10,
    nom: 'Koné',
    prenom: 'Awa',
    nomComplet: 'Awa Koné',
    telephone: '+225 07 11 22 33 44',
    email: 'awa@patient.ci',
    dateNaissance: '1992-05-18',
    sexe: 'F',
    adresse: 'Riviera 2, Cocody, Abidjan',
    assuranceNom: 'NSIA Santé',
    assuranceNumero: 'NSIA-225-001847',
    rappelSmsActif: true,
    consentementDonnees: true,
    statut: 'ACTIF',
    derniereVisite: addDaysIso(today, -12),
  },
  {
    id: 11,
    nom: 'Bamba',
    prenom: 'Fatou',
    nomComplet: 'Fatou Bamba',
    telephone: '+225 05 45 67 89 10',
    email: 'fatou.bamba@example.test',
    dateNaissance: '1987-09-03',
    sexe: 'F',
    adresse: 'Angré, Cocody',
    assuranceNom: 'MUGEF-CI',
    assuranceNumero: 'MUGEF-00421',
    rappelSmsActif: true,
    consentementDonnees: true,
    statut: 'ACTIF',
    derniereVisite: addDaysIso(today, -4),
  },
  {
    id: 12,
    nom: 'N’Guessan',
    prenom: 'Karim',
    nomComplet: 'Karim N’Guessan',
    telephone: '+225 01 02 03 04 05',
    email: 'karim.nguessan@example.test',
    dateNaissance: '1978-02-14',
    sexe: 'M',
    adresse: 'Marcory Résidentiel',
    assuranceNom: null,
    assuranceNumero: null,
    rappelSmsActif: false,
    consentementDonnees: true,
    statut: 'ACTIF',
    derniereVisite: addDaysIso(today, -35),
  },
];

let rendezVous: RendezVous[] = [
  createRendezVous(801, 10, 3, today, '09:30', 'ARRIVE'),
  createRendezVous(802, 11, 4, addDaysIso(today, 1), '10:30', 'PLANIFIE'),
  createRendezVous(803, 12, 5, addDaysIso(today, 2), '14:00', 'PLANIFIE'),
  createRendezVous(804, 10, 3, addDaysIso(today, -2), '11:00', 'TERMINE'),
];

function createRendezVous(
  id: number,
  patientId: number,
  praticienId: number,
  dateRdv: string,
  heureDebut: string,
  statut: RendezVous['statut'],
): RendezVous {
  const patient = patients.find((item) => item.id === patientId) ?? patients[0];
  const praticien = catalog.praticiens.find((item) => item.id === praticienId) ?? catalog.praticiens[0];
  const [hour, minute] = heureDebut.split(':').map(Number);
  const fin = new Date(2000, 0, 1, hour, minute + 30);
  return {
    id,
    patientId,
    patientNomComplet: patient.nomComplet,
    patientTelephone: patient.telephone,
    praticienId,
    praticienNomComplet: praticien.nomComplet,
    praticienSpecialite: praticien.specialite,
    praticienCouleur: praticien.couleurAgenda,
    creneauId: 7000 + id,
    motifId: 1,
    motifLibelle: 'Consultation de suivi',
    dateRdv,
    heureDebut,
    heureFin: `${String(fin.getHours()).padStart(2, '0')}:${String(fin.getMinutes()).padStart(2, '0')}`,
    statut,
    source: 'SECRETARIAT',
    notes: null,
    rappelEnvoye: false,
    factureId: null,
    factureStatut: null,
    arriveA: statut === 'ARRIVE' ? new Date().toISOString() : null,
    termineA: statut === 'TERMINE' ? new Date().toISOString() : null,
  };
}

const motifs: MotifPublic[] = [
  { id: 1, libelle: 'Consultation médecine générale', dureeMinutes: 30, tarifFcfa: 15000 },
  { id: 2, libelle: 'Consultation de suivi', dureeMinutes: 25, tarifFcfa: 12000 },
  { id: 3, libelle: 'Bilan de prévention', dureeMinutes: 40, tarifFcfa: 20000 },
];
const tarifs: TarifPublic[] = [
  { id: 1, code: 'CONSULT', libelle: 'Consultation standard', tarifFcfa: 15000 },
  { id: 2, code: 'SUIVI', libelle: 'Consultation de suivi', tarifFcfa: 12000 },
  { id: 3, code: 'ECG', libelle: 'Électrocardiogramme', tarifFcfa: 10000 },
];
const staff: StaffAccount[] = [
  ...catalog.praticiens
    .filter((item) => item.cabinetSlug === cabinet.slug)
    .map((item) => ({
      id: item.id,
      nom: item.nom,
      prenom: item.prenom.replace(/^Dr\s+/, ''),
      nomComplet: item.nomComplet,
      email: `dr.${item.nom.toLowerCase()}@horizon.ci`,
      telephone: '+225 07 00 00 00 00',
      roles: ['PRATICIEN'] as Role[],
      actif: true,
      praticienId: item.id,
      specialite: item.specialite,
      tarifConsultationFcfa: item.tarifConsultationFcfa,
    })),
  {
    id: 20,
    nom: 'Kouadio',
    prenom: 'Nadia',
    nomComplet: 'Nadia Kouadio',
    email: 'secretaire@horizon.ci',
    telephone: '+225 05 00 00 00 00',
    roles: ['SECRETAIRE'],
    actif: true,
    praticienId: null,
    specialite: null,
    tarifConsultationFcfa: null,
  },
  {
    id: 21,
    nom: 'Yao',
    prenom: 'Serge',
    nomComplet: 'Serge Yao',
    email: 'caisse@horizon.ci',
    telephone: '+225 01 00 00 00 00',
    roles: ['CAISSIERE'],
    actif: true,
    praticienId: null,
    specialite: null,
    tarifConsultationFcfa: null,
  },
];

const publicSlots = catalog.praticiens.flatMap((item) => buildDemoSlotsForDoctor(item.id, item.nomComplet));
let creneaux: CreneauPro[] = publicSlots.map((slot) => ({
  ...slot,
  praticienNomComplet: slot.praticienNom,
  praticienCouleur: catalog.praticiens.find((item) => item.id === slot.praticienId)?.couleurAgenda ?? '#1B787B',
}));
let nextId = 900;
let dayClosed = false;
let profilePatientId = 10;
let dossier: CabinetDossierDetail = createDossier();
let registeredDossiers: CabinetDossierDetail[] = [];
let pendingDossier: CabinetDossierDetail | null = null;
let missingDossier: CabinetDossierDetail | null = null;
let platformSettings: PlatformSettings = {
  cabinetRegistrationEnabled: true,
  supportEmail: 'contact@moncabinet.ci',
  updatedAt: new Date().toISOString(),
};
let appNotifications: AppNotification[] = [];

const consultations: Consultation[] = [
  {
    id: 301,
    dossierMedicalId: 10,
    patientId: 10,
    patientNomComplet: 'Awa Koné',
    praticienId: 3,
    praticienNomComplet: 'Dr Aminata Diallo',
    praticienSpecialite: 'Médecine générale',
    rendezVousId: 804,
    dateConsultation: new Date(Date.now() - 86400000 * 12).toISOString(),
    typeConsultation: 'Suivi médical',
    tensionArterielle: '118/76',
    poulsBpm: 72,
    temperatureC: '36.8',
    poidsKg: '62',
    motif: 'Bilan annuel',
    observations: 'État général satisfaisant, constantes normales.',
    examenClinique: 'Auscultation cardio-pulmonaire normale.',
    diagnostic: 'Bilan de santé normal',
    conduiteATenir: 'Contrôle dans 6 mois.',
    actesRealises: 'Consultation et prise de constantes',
    notesComplementaires: null,
  },
];

const documents: DocumentMedical[] = [
  {
    id: 401,
    patientId: 10,
    patientNomComplet: 'Awa Koné',
    praticienId: 3,
    praticienNomComplet: 'Dr Aminata Diallo',
    titre: 'Compte rendu ECG',
    categorie: 'BIOLOGIE',
    nomFichier: 'compte-rendu-ecg.pdf',
    tailleLabel: '840 Ko',
    resume: 'Résultats dans les valeurs attendues.',
    dateDocument: addDaysIso(today, -12),
  },
  {
    id: 402,
    patientId: 11,
    patientNomComplet: 'Fatou Bamba',
    praticienId: 5,
    praticienNomComplet: 'Dr Aya Kouassi',
    titre: 'Certificat médical',
    categorie: 'CERTIFICAT',
    nomFichier: 'certificat-medical.pdf',
    tailleLabel: '320 Ko',
    resume: 'Certificat de consultation.',
    dateDocument: addDaysIso(today, -4),
  },
];

let ordonnances: Ordonnance[] = [
  {
    id: 201,
    numeroOrdonnance: 'ORD-2026-1128',
    dossierMedicalId: 10,
    patientId: 10,
    patientNomComplet: 'Awa Koné',
    patientDateNaissance: '1992-05-18',
    patientTelephone: '+225 07 11 22 33 44',
    consultationId: 301,
    praticienId: 3,
    praticienNomComplet: 'Dr Aminata Diallo',
    praticienSpecialite: 'Médecine générale',
    praticienNumeroOrdre: 'ONMCI-2016-1142',
    cabinetNom: cabinet.nom,
    cabinetAdresse: cabinet.adresse,
    cabinetTelephone: cabinet.telephone,
    dateOrdonnance: addDaysIso(today, -12),
    signee: true,
    dateSignature: new Date(Date.now() - 86400000 * 12).toISOString(),
    instructionsGenerales: 'Prendre après les repas.',
    lignes: [
      { id: 1, ordre: 1, medicament: 'Paracétamol 1000 mg', posologie: '1 comprimé matin et soir', duree: '5 jours', instructions: null },
    ],
  },
];

const paiements: Paiement[] = [
  {
    id: 501,
    factureId: 601,
    numeroFacture: 'FAC-2026-0601',
    patientNomComplet: 'Awa Koné',
    montantFcfa: 15000,
    modePaiement: 'ORANGE_MONEY',
    referenceTransaction: 'OM-TEST-501',
    datePaiement: new Date().toISOString(),
    enregistreParNom: 'Serge Yao',
    notes: 'Paiement de démonstration',
  },
];

let factures: Facture[] = [
  {
    id: 601,
    numeroFacture: 'FAC-2026-0601',
    patientId: 10,
    patientNomComplet: 'Awa Koné',
    patientTelephone: '+225 07 11 22 33 44',
    rendezVousId: 804,
    dateEmission: addDaysIso(today, -2),
    dateEcheance: addDaysIso(today, 5),
    montantBrutFcfa: 25000,
    couvertureAssuranceLibelle: 'NSIA Santé',
    tauxCouverturePct: 40,
    montantCouvertureFcfa: 10000,
    montantTotalFcfa: 25000,
    montantPayeFcfa: 15000,
    resteAPayerFcfa: 10000,
    statut: 'EN_ATTENTE',
    notes: null,
    lignes: [
      { id: 1, libelle: 'Consultation standard', quantite: 1, prixUnitaireFcfa: 15000, montantLigneFcfa: 15000 },
      { id: 2, libelle: 'Électrocardiogramme', quantite: 1, prixUnitaireFcfa: 10000, montantLigneFcfa: 10000 },
    ],
    paiements: paiements.filter((item) => item.factureId === 601),
  },
  {
    id: 602,
    numeroFacture: 'FAC-2026-0602',
    patientId: 11,
    patientNomComplet: 'Fatou Bamba',
    patientTelephone: '+225 05 45 67 89 10',
    rendezVousId: 802,
    dateEmission: today,
    dateEcheance: addDaysIso(today, 7),
    montantBrutFcfa: 15000,
    couvertureAssuranceLibelle: null,
    tauxCouverturePct: 0,
    montantCouvertureFcfa: 0,
    montantTotalFcfa: 15000,
    montantPayeFcfa: 0,
    resteAPayerFcfa: 15000,
    statut: 'EN_ATTENTE',
    notes: null,
    lignes: [
      { id: 1, libelle: 'Consultation standard', quantite: 1, prixUnitaireFcfa: 15000, montantLigneFcfa: 15000 },
    ],
    paiements: [],
  },
];

const rolePermissions: RolePermissionRow[] = [
  { key: 'patients.read', label: 'Consulter les dossiers patients', admin: true, praticien: true, secretaire: true, caissiere: true },
  { key: 'patients.write', label: 'Créer et modifier les patients', admin: true, praticien: true, secretaire: true, caissiere: false },
  { key: 'billing.write', label: 'Encaisser et gérer les factures', admin: true, praticien: false, secretaire: false, caissiere: true },
];
let demoChecklist: OnboardingChecklist = {
  infoOk: true,
  horairesOk: true,
  equipeOk: true,
  tarifsOk: true,
  completedCount: 4,
  totalCount: 4,
};

const plans: SubscriptionPlan[] = [
  {
    id: 2,
    code: 'ESSENTIEL',
    nom: 'Cabinet Essentiel',
    tarifMensuelFcfa: 30000,
    tarifAnnuelFcfa: 350000,
    maxPraticiens: 5,
    description: "Jusqu'à 5 praticiens • Patients illimités • Agenda, dossiers, facturation, caisse & rappels SMS inclus.",
    badgeLabel: 'Recommandé',
    activeEstablishmentsCount: 8,
  },
];
const establishmentRows: EstablishmentRow[] = catalog.cabinets.map((item, index) => ({
  cabinetId: item.id,
  slug: item.slug,
  nom: item.nom,
  typeEtablissement: item.typeEtablissement,
  specialitePrincipale: item.specialitePrincipale,
  ville: item.ville,
  commune: item.commune,
  telephone: item.telephone,
  email: item.email,
  actif: true,
  planNom: plans[index % plans.length].nom,
  abonnementStatut: 'ACTIF',
  dateEcheance: addDaysIso(today, 90 + index),
  nombrePraticiens: item.nombrePraticiens,
  nombrePatients: 120 + index * 47,
  numeroDossier: `MC-CI-2026-0${101 + index}`,
  dossierStatut: index === 0 ? 'APPROUVE' : index === 1 ? 'APPROUVE' : 'EN_VERIFICATION',
}));

let platformUsers: PlatformUser[] = [
  { id: 1, nomComplet: 'Admin Plateforme Kouakou', email: 'superadmin@moncabinet.ci', telephone: '+225 27 22 00 00 01', roles: ['SUPER_ADMIN'], cabinetId: null, cabinetNom: 'MonCabinet Plateforme', actif: true },
  ...staff.map((item) => ({
    id: 100 + item.id,
    nomComplet: item.nomComplet,
    email: item.email,
    telephone: item.telephone,
    roles: item.roles,
    cabinetId: 1,
    cabinetNom: cabinet.nom,
    actif: item.actif,
  })),
];
let supportTickets: SupportTicket[] = [
  { id: 1, reference: 'SUP-2026-0041', cabinetId: 1, etablissementNom: cabinet.nom, sujet: 'Configuration des SMS', message: 'Aide sur la configuration des rappels.', priorite: 'NORMALE', statut: 'OUVERT', demandeurEmail: 'accueil@horizon-abidjan.ci', reponseAdmin: null, createdAt: new Date().toISOString(), resolvedAt: null },
  { id: 2, reference: 'SUP-2026-0038', cabinetId: 2, etablissementNom: 'Clinique Sainte-Marie Marcory', sujet: 'Question abonnement', message: 'Demande de précision sur le renouvellement.', priorite: 'HAUTE', statut: 'EN_COURS', demandeurEmail: 'contact@saintemarie-marcory.ci', reponseAdmin: null, createdAt: addDaysIso(today, -1), resolvedAt: null },
];
let mapProfiles: Record<number, MapProfileSettings> = {};
let abonnement: AbonnementDetail = {
  id: 1,
  statut: 'ACTIF',
  tarifAnnuelFcfa: 350000,
  dateDebut: addDaysIso(today, -30),
  dateFinEssai: addDaysIso(today, -1),
  dateEcheance: addDaysIso(today, 84),
  joursRestants: 84,
  lectureSeule: false,
  renouvellements: [],
};

function ok(value: unknown): UiTestResult {
  return { kind: 'value', value };
}

function fail(status: number, code: string, message: string): UiTestResult {
  return { kind: 'error', status, code, message };
}

function objectBody(body: BodyInit | null | undefined): Record<string, unknown> {
  if (typeof body !== 'string') return {};
  try {
    const parsed: unknown = JSON.parse(body);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

function stringValue(body: Record<string, unknown>, key: string, fallback = ''): string {
  const value = body[key];
  return typeof value === 'string' ? value : fallback;
}

function numberValue(body: Record<string, unknown>, key: string, fallback = 0): number {
  const value = Number(body[key]);
  return Number.isFinite(value) ? value : fallback;
}

function makeUser(role: Role, email: string, name?: { nom: string; prenom: string }): UserProfile {
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const person = name ?? (role === 'PATIENT' ? { nom: 'Koné', prenom: 'Awa' } : { nom: 'Diallo', prenom: 'Aminata' });
  const fullName = `${person.prenom} ${person.nom}`;
  return {
    id: role === 'PATIENT' ? 50 : isSuperAdmin ? 1 : role === 'RESPONSABLE' ? 5 : role === 'PRATICIEN' ? 3 : role === 'SECRETAIRE' ? 20 : 21,
    cabinetId: isSuperAdmin ? null : 1,
    cabinetSlug: isSuperAdmin ? null : cabinet.slug,
    cabinetNom: isSuperAdmin ? 'MonCabinet Plateforme' : cabinet.nom,
    nom: person.nom,
    prenom: person.prenom,
    nomComplet: fullName,
    email,
    telephone: role === 'PATIENT' ? patients[0].telephone : '+225 07 00 00 00 00',
    roles: [role],
    praticienId: role === 'PRATICIEN' ? 3 : null,
    patientId: role === 'PATIENT' ? 10 : null,
  };
}

export function createUiTestAuthResponse(email: string, password: string, slug = ''): AuthResponse | null {
  const profile = UI_TEST_PROFILES.find(
    (item) =>
      item.email === email.trim().toLowerCase() &&
      item.password === password &&
      (!item.slug || item.slug === slug.trim()),
  );
  if (!profile) return null;
  const roleByLabel: Record<(typeof UI_TEST_PROFILES)[number]['label'], Role> = {
    Patient: 'PATIENT',
    'Super Admin': 'SUPER_ADMIN',
    Praticien: 'PRATICIEN',
    Responsable: 'RESPONSABLE',
    Secrétaire: 'SECRETAIRE',
    Caissière: 'CAISSIERE',
  };
  const role = roleByLabel[profile.label];
  const person = profile.label === 'Patient'
    ? { nom: 'Koné', prenom: 'Awa' }
    : profile.label === 'Super Admin'
      ? { nom: 'Kouakou', prenom: 'Admin Plateforme' }
      : profile.label === 'Praticien'
        ? { nom: 'Diallo', prenom: 'Aminata' }
        : profile.label === 'Responsable'
          ? { nom: 'Koffi', prenom: 'Jean' }
          : profile.label === 'Secrétaire'
            ? { nom: 'Kouadio', prenom: 'Nadia' }
            : { nom: 'Yao', prenom: 'Serge' };
  return {
    accessToken: role === 'PATIENT' ? DEMO_PATIENT_ACCESS_TOKEN : DEMO_ACCESS_TOKEN,
    refreshToken: role === 'PATIENT' ? DEMO_PATIENT_ACCESS_TOKEN : DEMO_ACCESS_TOKEN,
    expiresInMs: 60 * 60 * 1000,
    user: makeUser(role, profile.email, person),
  };
}

function makePortal(slug: string): CabinetPortal {
  const selected = catalog.cabinets.find((item) => item.slug === slug) ?? catalog.cabinets[0];
  const doctors = catalog.praticiens.filter((item) => item.cabinetSlug === selected.slug);
  const baseFee = doctors[0]?.tarifConsultationFcfa ?? 15000;
  return {
    cabinet: publicCabinets.find((item) => item.slug === selected.slug) ?? publicCabinets[0],
    praticiens: doctors.map((item) => ({
      id: item.id,
      nom: item.nom,
      prenom: item.prenom,
      nomComplet: item.nomComplet,
      specialite: item.specialite,
      bio: item.bio,
      numeroOrdre: item.numeroOrdre,
      tarifConsultationFcfa: item.tarifConsultationFcfa,
      couleurAgenda: item.couleurAgenda,
    })),
    motifs: [
      { id: 1, libelle: `Consultation ${doctors[0]?.specialite.toLowerCase() ?? 'générale'}`, dureeMinutes: 30, tarifFcfa: baseFee },
      { id: 2, libelle: 'Consultation de suivi', dureeMinutes: 25, tarifFcfa: Math.max(10000, baseFee - 3000) },
      { id: 3, libelle: 'Bilan de prévention', dureeMinutes: 40, tarifFcfa: baseFee + 5000 },
    ],
    tarifs: [
      { id: 1, code: 'CONSULT', libelle: 'Consultation standard', tarifFcfa: baseFee },
      { id: 2, code: 'SUIVI', libelle: 'Consultation de suivi', tarifFcfa: Math.max(10000, baseFee - 3000) },
    ],
  };
}

function createDossier(overrides: Partial<CabinetDossierDetail> = {}): CabinetDossierDetail {
  return {
    id: 1,
    cabinetId: 1,
    cabinetSlug: cabinet.slug,
    cabinetNom: cabinet.nom,
    typeEtablissement: 'Cabinet médical',
    specialitePrincipale: 'Médecine générale & Pédiatrie',
    adresse: cabinet.adresse,
    commune: cabinet.commune,
    ville: 'Abidjan',
    telephonePro: cabinet.telephone,
    emailPro: cabinet.email,
    responsableMedicoLegal: 'Dr Aminata Diallo',
    numeroDossier: 'MC-CI-2026-0101',
    statut: 'APPROUVE',
    typePromoteur: 'MORALE',
    raisonSociale: 'Horizon Santé SARL',
    formeJuridique: 'SARL',
    numeroRccm: 'CI-ABJ-03-2020-B12-01122',
    numeroDfe: 'DFE-2026-0101',
    representantLegal: 'Jean Koffi',
    promoteurNom: 'Jean Koffi',
    promoteurTelephone: '+225 07 10 20 30 40',
    promoteurEmail: 'gerant@horizon.ci',
    promoteurCni: 'CI-ABJ-2026-0101',
    horaires: 'Lun - Sam • 07:30 - 19:00',
    dateCreationEtablissement: null,
    numeroOrdre: null,
    cguAcceptees: true,
    cguAccepteesLe: addDaysIso(today, -30),
    passwordAccountActivated: true,
    motifDecision: null,
    verifiePar: 'Admin Plateforme Kouakou',
    dateSoumission: addDaysIso(today, -30),
    dateDecision: addDaysIso(today, -25),
    documents: [
      { id: 1, codeType: 'RCCM', libelle: 'Registre de commerce', description: null, nomFichier: 'rccm-horizon.pdf', tailleLabel: '1,2 Mo', contentType: 'application/pdf', fichierDisponible: true, statut: 'VALIDE', commentaire: null },
      { id: 2, codeType: 'AUTORISATION', libelle: 'Autorisation d’exercice', description: null, nomFichier: 'autorisation.pdf', tailleLabel: '980 Ko', contentType: 'application/pdf', fichierDisponible: true, statut: 'VALIDE', commentaire: null },
      { id: 3, codeType: 'IDENTITE', libelle: 'Pièce d’identité du responsable', description: null, nomFichier: 'identite.pdf', tailleLabel: '740 Ko', contentType: 'application/pdf', fichierDisponible: true, statut: 'VALIDE', commentaire: null },
    ],
    history: [
      { id: 1, evenement: 'DOSSIER_SOUMIS', auteur: 'Jean Koffi', details: 'Dossier transmis pour vérification.', dateEvenement: addDaysIso(today, -30) },
      { id: 2, evenement: 'DOSSIER_APPROUVE', auteur: 'Admin Plateforme Kouakou', details: 'Les documents ont été validés.', dateEvenement: addDaysIso(today, -25) },
    ],
    ...overrides,
  };
}

function demoDossiers(): CabinetDossierDetail[] {
  if (!pendingDossier) {
    pendingDossier = createDossier({
      id: 2,
      cabinetId: 3,
      cabinetSlug: 'polyclinique-les-oliviers',
      cabinetNom: 'Polyclinique Les Oliviers',
      numeroDossier: 'MC-CI-2026-0419',
      statut: 'EN_VERIFICATION',
      typeEtablissement: 'Polyclinique',
      specialitePrincipale: 'Gynécologie & Dermatologie',
      commune: 'Cocody, Abidjan',
      documents: [
        { id: 4, codeType: 'RCCM', libelle: 'Registre de commerce', description: null, nomFichier: 'rccm-oliviers.pdf', tailleLabel: '1,1 Mo', contentType: 'application/pdf', fichierDisponible: true, statut: 'DEPOSE', commentaire: null },
        { id: 5, codeType: 'AUTORISATION', libelle: 'Autorisation d’exercice', description: null, nomFichier: null, tailleLabel: null, contentType: null, fichierDisponible: false, statut: 'EN_ATTENTE', commentaire: null },
      ],
    });
    missingDossier = createDossier({
      id: 3,
      cabinetId: 4,
      cabinetSlug: 'centre-dentaire-plateau',
      cabinetNom: 'Centre Médical & Labo Plateau',
      numeroDossier: 'MC-CI-2026-0417',
      statut: 'DOCUMENTS_MANQUANTS',
      typeEtablissement: 'Centre médical',
    });
  }
  if (!pendingDossier || !missingDossier) throw new Error('Les dossiers de démonstration ne sont pas initialisés.');
  return [pendingDossier, missingDossier, dossier, ...registeredDossiers];
}

function dashboardOverview(period: string): DashboardOverview {
  const metric = (value: number, formattedValue: string) => ({
    value,
    formattedValue,
    deltaPercent: 4,
    subtitle: 'Simulation locale',
  });
  return {
    period,
    cabinetNom: cabinet.nom,
    abonnementStatut: 'ACTIF',
    joursRestantsAbonnement: 84,
    rdvAujourdHui: metric(8, '8'),
    patientsRecus: metric(5, '5'),
    patientsEnAttente: metric(2, '2'),
    chiffreAffairesJour: metric(125000, '125 000 FCFA'),
    facturesImpayees: metric(3, '3'),
    tauxAbsence: metric(5, '5 %'),
    evolutionCa: [
      { label: 'Lun', value: 85000, secondaryValue: 62000 },
      { label: 'Mar', value: 112000, secondaryValue: 96000 },
      { label: 'Mer', value: 125000, secondaryValue: 88000 },
      { label: 'Jeu', value: 98000, secondaryValue: 105000 },
      { label: 'Ven', value: 140000, secondaryValue: 118000 },
    ],
    consultationsParJour: [
      { label: 'Lun', value: 7, secondaryValue: 5 },
      { label: 'Mar', value: 9, secondaryValue: 8 },
      { label: 'Mer', value: 8, secondaryValue: 6 },
      { label: 'Jeu', value: 6, secondaryValue: 7 },
      { label: 'Ven', value: 11, secondaryValue: 9 },
    ],
    repartitionPraticiens: praticiens.slice(0, 3).map((item, index) => ({
      praticienNom: item.nomComplet,
      specialite: item.specialite,
      couleur: item.couleurAgenda,
      consultations: 18 - index * 4,
    })),
    repartitionPaiements: [
      { mode: 'ESPECES', label: 'Espèces', montantFcfa: 85000, count: 6 },
      { mode: 'ORANGE_MONEY', label: 'Orange Money', montantFcfa: 40000, count: 3 },
      { mode: 'WAVE', label: 'Wave', montantFcfa: 25000, count: 2 },
    ],
    presenceVsAbsence: [
      { label: 'Présents', value: 8, secondaryValue: 0 },
      { label: 'Absents', value: 1, secondaryValue: 0 },
    ],
    activiteRecente: [
      { type: 'DEMO', titre: 'Mode test actif', description: 'Les actions sont simulées localement.', timestamp: new Date().toISOString() },
    ],
    prochainsRendezVous: rendezVous.filter((item) => item.dateRdv >= today).slice(0, 5),
  };
}

function patientDetail(patientId: number): PatientAdminDetail {
  const patient = patients.find((item) => item.id === patientId) ?? patients[0];
  return {
    patient,
    rendezVous: rendezVous.filter((item) => item.patientId === patient.id),
    accesDossier: [
      { id: 1, patientId: patient.id, utilisateurNom: 'Dr Aminata Diallo', utilisateurRoles: 'PRATICIEN', action: 'CONSULTATION_DOSSIER', details: 'Consultation du dossier de démonstration.', dateAcces: new Date().toISOString() },
    ],
  };
}

function createOrdonnance(body: Record<string, unknown>): Ordonnance {
  const patientId = numberValue(body, 'patientId', 10);
  const patient = patients.find((item) => item.id === patientId) ?? patients[0];
  const sourceLines = Array.isArray(body.lignes) ? body.lignes : [];
  const lignes = sourceLines.map((line, index) => {
    const item = line !== null && typeof line === 'object' ? line as Record<string, unknown> : {};
    return {
      id: index + 1,
      ordre: numberValue(item, 'ordre', index + 1),
      medicament: stringValue(item, 'medicament', 'Paracétamol 500 mg'),
      posologie: stringValue(item, 'posologie', '1 comprimé matin et soir'),
      duree: stringValue(item, 'duree', '5 jours'),
      instructions: stringValue(item, 'instructions') || null,
    };
  });
  return {
    id: nextId++,
    numeroOrdonnance: `ORD-TEST-${nextId}`,
    dossierMedicalId: patient.id,
    patientId: patient.id,
    patientNomComplet: patient.nomComplet,
    patientDateNaissance: patient.dateNaissance,
    patientTelephone: patient.telephone,
    consultationId: numberValue(body, 'consultationId') || null,
    praticienId: 3,
    praticienNomComplet: 'Dr Aminata Diallo',
    praticienSpecialite: 'Médecine générale',
    praticienNumeroOrdre: 'ONMCI-2016-1142',
    cabinetNom: cabinet.nom,
    cabinetAdresse: cabinet.adresse,
    cabinetTelephone: cabinet.telephone,
    dateOrdonnance: new Date().toISOString(),
    signee: false,
    dateSignature: null,
    instructionsGenerales: stringValue(body, 'instructionsGenerales') || null,
    lignes,
  };
}

function makeInvoice(body: Record<string, unknown>): Facture {
  const patientId = numberValue(body, 'patientId', 10);
  const patient = patients.find((item) => item.id === patientId) ?? patients[0];
  const sourceLines = Array.isArray(body.lignes) ? body.lignes : [];
  const lignes = sourceLines.map((line, index) => {
    const item = line !== null && typeof line === 'object' ? line as Record<string, unknown> : {};
    const quantite = numberValue(item, 'quantite', 1);
    const prixUnitaireFcfa = numberValue(item, 'prixUnitaireFcfa', 15000);
    return {
      id: index + 1,
      libelle: stringValue(item, 'libelle', 'Consultation standard'),
      quantite,
      prixUnitaireFcfa,
      montantLigneFcfa: quantite * prixUnitaireFcfa,
    };
  });
  const montantTotalFcfa = lignes.reduce((total, item) => total + item.montantLigneFcfa, 0) || 15000;
  const tauxCouverturePct = numberValue(body, 'tauxCouverturePct');
  const montantCouvertureFcfa = Math.round(montantTotalFcfa * tauxCouverturePct / 100);
  const id = nextId++;
  return {
    id,
    numeroFacture: `FAC-TEST-${id}`,
    patientId,
    patientNomComplet: patient.nomComplet,
    patientTelephone: patient.telephone,
    rendezVousId: null,
    dateEmission: today,
    dateEcheance: addDaysIso(today, 7),
    montantBrutFcfa: montantTotalFcfa,
    couvertureAssuranceLibelle: stringValue(body, 'couvertureAssuranceLibelle') || null,
    tauxCouverturePct,
    montantCouvertureFcfa,
    montantTotalFcfa,
    montantPayeFcfa: 0,
    resteAPayerFcfa: montantTotalFcfa,
    statut: 'EN_ATTENTE',
    notes: stringValue(body, 'notes') || null,
    lignes,
    paiements: [],
  };
}

function mapProfile(cabinetId: number): MapProfileSettings {
  return mapProfiles[cabinetId] ?? {
    cabinetId,
    latitude: 5.3599,
    longitude: -3.9675,
    coordonneesValidees: false,
    profilPublie: false,
    actif: true,
    dossierStatut: cabinetId === 1 ? 'APPROUVE' : 'EN_VERIFICATION',
  };
}

function listForDate(date: string): Paiement[] {
  return paiements.filter((item) => item.datePaiement.slice(0, 10) === date);
}

function cashSummary(date: string): CaisseJourSummary {
  const items = listForDate(date);
  const totalForMode = (mode: Paiement['modePaiement']) =>
    items.filter((item) => item.modePaiement === mode).reduce((sum, item) => sum + item.montantFcfa, 0);
  const totalEspeces = totalForMode('ESPECES');
  const totalOrangeMoney = totalForMode('ORANGE_MONEY');
  const totalMtnMomo = totalForMode('MTN_MOMO');
  const totalWave = totalForMode('WAVE');
  const totalCarte = totalForMode('CARTE_BANCAIRE');
  const total = totalEspeces + totalOrangeMoney + totalMtnMomo + totalWave + totalCarte;
  const cloture = dayClosed
    ? {
        id: 1,
        dateCloture: date,
        totalEspecesFcfa: totalEspeces,
        totalOrangeMoneyFcfa: totalOrangeMoney,
        totalMtnMomoFcfa: totalMtnMomo,
        totalWaveFcfa: totalWave,
        totalCarteBancaireFcfa: totalCarte,
        totalGeneralFcfa: total,
        nombrePaiements: items.length,
        especesCompteesFcfa: total,
        ecartFcfa: 0,
        notesCloture: 'Clôture simulée',
        clotureParNom: 'Serge Yao',
        verrouillee: true,
        motifReouverture: null,
        reouverteParNom: null,
        dateReouverture: null,
        createdAt: new Date().toISOString(),
      } satisfies ClotureJournee
    : null;
  return {
    date,
    totalEncaisseFcfa: total,
    totalEspecesFcfa: totalEspeces,
    totalOrangeMoneyFcfa: totalOrangeMoney,
    totalMtnMomoFcfa: totalMtnMomo,
    totalWaveFcfa: totalWave,
    totalCarteBancaireFcfa: totalCarte,
    nombrePaiements: items.length,
    facturesRestantesCount: factures.filter((item) => item.resteAPayerFcfa > 0).length,
    facturesRestantesMontantFcfa: factures.reduce((sum, item) => sum + item.resteAPayerFcfa, 0),
    journeeCloturee: dayClosed,
    cloture,
    paiementsDuJour: items,
  };
}

function demoVerificationOverview(status: string): VerificationOverview {
  const rows = demoDossiers();
  const dossiers = status ? rows.filter((item) => item.statut === status) : rows;
  return {
    kpis: {
      total: rows.length,
      soumis: rows.filter((item) => item.statut === 'SOUMIS').length,
      enVerification: rows.filter((item) => item.statut === 'EN_VERIFICATION').length,
      documentsManquants: rows.filter((item) => item.statut === 'DOCUMENTS_MANQUANTS').length,
      approuves: rows.filter((item) => item.statut === 'APPROUVE').length,
      rejetes: rows.filter((item) => item.statut === 'REJETE').length,
    },
    dossiers,
  };
}

function getUserById(id: number): PlatformUser | undefined {
  return platformUsers.find((item) => item.id === id);
}

function localAuth(email: string, password: string): AuthResponse | null {
  const match = createUiTestAuthResponse(email, password, email === 'superadmin@moncabinet.ci' ? '' : 'horizon-abidjan');
  return match;
}

export async function simulateUiTestApi(path: string, request: UiTestRequest = {}): Promise<UiTestResult> {
  await new Promise((resolve) => window.setTimeout(resolve, 160));
  const url = new URL(path, window.location.origin);
  const { pathname } = url;
  const method = (request.method || 'GET').toUpperCase();
  const body = objectBody(request.body);

  if (pathname === '/api/auth/login' && method === 'POST') {
    const auth = localAuth(stringValue(body, 'email'), stringValue(body, 'password'));
    return auth ? ok(auth) : fail(401, 'INVALID_CREDENTIALS', 'Adresse e-mail ou mot de passe incorrect.');
  }
  if (pathname === '/api/auth/logout' && method === 'POST') return ok(undefined);

  if (pathname === '/api/public/discovery') return ok(catalog);
  if (pathname === '/api/public/cabinets' && method === 'GET') return ok(publicCabinets);
  if (pathname === '/api/public/platform-settings' && method === 'GET') {
    const publicSettings: PublicPlatformSettings = {
      cabinetRegistrationEnabled: platformSettings.cabinetRegistrationEnabled,
      supportEmail: platformSettings.supportEmail,
    };
    return ok(publicSettings);
  }
  if (pathname === '/api/notifications' && method === 'GET') return ok(appNotifications);
  if (pathname === '/api/notifications/unread-count' && method === 'GET') {
    return ok({ count: appNotifications.filter((item) => !item.read).length });
  }
  if (pathname === '/api/notifications/read-all' && method === 'POST') {
    appNotifications = appNotifications.map((item) => ({ ...item, read: true }));
    return ok(undefined);
  }
  const notificationReadMatch = pathname.match(/^\/api\/notifications\/(\d+)\/read$/);
  if (notificationReadMatch && method === 'PATCH') {
    const notificationId = Number(notificationReadMatch[1]);
    appNotifications = appNotifications.map((item) =>
      item.id === notificationId ? { ...item, read: true } : item
    );
    return ok(appNotifications.find((item) => item.id === notificationId));
  }
  if (pathname === '/api/public/establishments/map') {
    const entries: PublicEstablishmentMapEntry[] = catalog.cabinets.flatMap((item) =>
      item.latitude == null || item.longitude == null
        ? []
        : [{
            id: item.id,
            slug: item.slug,
            nom: item.nom,
            description: item.slogan,
            categorie: item.typeEtablissement,
            adresse: item.adresse,
            commune: item.commune,
            latitude: item.latitude,
            longitude: item.longitude,
            imageUrl: null,
            specialitePrincipale: item.specialitePrincipale,
            specialites: item.specialites,
          }],
    );
    return ok(entries);
  }
  if (pathname.startsWith('/api/public/praticiens/')) {
    const id = Number(pathname.split('/').pop());
    const detail: PublicDoctorDetail | null = buildDemoDoctorDetail(id);
    return detail ? ok(detail) : fail(404, 'DOCTOR_NOT_FOUND', 'Praticien introuvable dans les données de démonstration.');
  }

  const publicSlotsMatch = pathname.match(/^\/api\/public\/cabinets\/([^/]+)\/creneaux$/);
  if (publicSlotsMatch && method === 'GET') {
    const slug = publicSlotsMatch[1];
    const practitionerId = Number(url.searchParams.get('praticienId')) || null;
    const doctors = catalog.praticiens.filter(
      (item) => item.cabinetSlug === slug && (!practitionerId || item.id === practitionerId),
    );
    return ok(doctors.flatMap((item) => buildDemoSlotsForDoctor(item.id, item.nomComplet)));
  }
  const portalMatch = pathname.match(/^\/api\/public\/cabinets\/([^/]+)$/);
  if (portalMatch && method === 'GET') return ok(makePortal(portalMatch[1]));

  if (pathname === '/api/public/contact' || pathname.startsWith('/api/public/newsletter')) {
    return ok({ message: 'Merci, votre demande a bien été enregistrée en mode test.', subscribed: true });
  }
  if (pathname === '/api/public/onboarding/register' && method === 'POST') {
    const cabinetNom = stringValue(body, 'cabinetNom', 'Nouveau cabinet de démonstration');
    const created = createDossier({
      id: nextId++,
      cabinetId: nextId,
      cabinetSlug: `cabinet-test-${nextId}`,
      cabinetNom,
      numeroDossier: `MC-TEST-${String(nextId).padStart(4, '0')}`,
      statut: 'SOUMIS',
      typeEtablissement: stringValue(body, 'typeEtablissement', 'Cabinet médical'),
      specialitePrincipale: stringValue(body, 'specialitePrincipale', 'Médecine générale'),
      adresse: stringValue(body, 'adresse', cabinet.adresse),
      commune: stringValue(body, 'commune', cabinet.commune),
      ville: stringValue(body, 'ville', 'Abidjan'),
      telephonePro: stringValue(body, 'telephonePro', cabinet.telephone),
      emailPro: stringValue(body, 'emailPro', cabinet.email),
      promoteurNom: `${stringValue(body, 'responsablePrenom', 'Jean')} ${stringValue(body, 'responsableNom', 'Koffi')}`,
      promoteurEmail: stringValue(body, 'responsableEmail', 'responsable@example.test'),
    });
    registeredDossiers = [created, ...registeredDossiers];
    return ok(created);
  }
  if (pathname.startsWith('/api/public/onboarding/suivi/')) {
    const code = decodeURIComponent(pathname.split('/').pop() ?? '');
    const tracked = [...registeredDossiers, ...demoDossiers()].find((item) => item.numeroDossier === code);
    return tracked ? ok(tracked) : fail(404, 'DOSSIER_NOT_FOUND', 'Aucun dossier ne correspond à cette référence de démonstration.');
  }
  if (pathname === '/api/public/onboarding/activate' && method === 'POST') {
    const code = stringValue(body, 'numeroDossier');
    const tracked = [...registeredDossiers, ...demoDossiers()].find((item) => item.numeroDossier === code);
    if (!tracked) return fail(404, 'DOSSIER_NOT_FOUND', 'Aucun dossier ne correspond à cette référence de démonstration.');
    const updated = { ...tracked, passwordAccountActivated: true };
    registeredDossiers = registeredDossiers.map((item) => item.id === updated.id ? updated : item);
    if (dossier.id === updated.id) dossier = updated;
    if (pendingDossier?.id === updated.id) pendingDossier = updated;
    if (missingDossier?.id === updated.id) missingDossier = updated;
    return ok(updated);
  }

  const smsMatch = pathname.match(/^\/api\/public\/cabinets\/([^/]+)\/sms-code$/);
  if (smsMatch && method === 'POST') {
    return ok({
      message: 'Code de démonstration généré : 123456.',
      statutSms: 'ENVOYE',
      devCodePreview: '123456',
      expiresInSeconds: 600,
    });
  }
  if (/^\/api\/public\/cabinets\/[^/]+\/patient-(session|registration)$/.test(pathname) && method === 'POST') {
    if (stringValue(body, 'code') !== '123456') {
      return fail(400, 'INVALID_VERIFICATION_CODE', 'Le code de démonstration attendu est 123456.');
    }
    const isRegistration = pathname.endsWith('patient-registration');
    const email = stringValue(body, 'email', 'awa@patient.ci');
    const patientUser = makeUser('PATIENT', email, {
      nom: stringValue(body, 'nom', 'Koné'),
      prenom: stringValue(body, 'prenom', 'Awa'),
    });
    return ok({
      accessToken: DEMO_PATIENT_ACCESS_TOKEN,
      refreshToken: DEMO_PATIENT_ACCESS_TOKEN,
      expiresInMs: 60 * 60 * 1000,
      user: patientUser,
      message: isRegistration ? 'Compte de démonstration créé.' : 'Session de démonstration ouverte.',
    });
  }
  const bookingMatch = pathname.match(/^\/api\/public\/cabinets\/([^/]+)\/rendez-vous$/);
  if (bookingMatch && method === 'POST') {
    if (stringValue(body, 'codeVerification') !== '123456') {
      return fail(400, 'INVALID_VERIFICATION_CODE', 'Le code de démonstration attendu est 123456.');
    }
    const selectedCabinet = catalog.cabinets.find((item) => item.slug === bookingMatch[1]) ?? cabinet;
    const requestedSlot = publicSlots.find((item) => item.id === numberValue(body, 'creneauId'));
    const doctor = catalog.praticiens.find((item) => item.id === requestedSlot?.praticienId) ?? catalog.praticiens[0];
    const id = nextId++;
    const confirmation: PublicBookingConfirmation = {
      rendezVousId: id,
      reference: `RDV-TEST-${id}`,
      cabinetNom: selectedCabinet.nom,
      cabinetAdresse: `${selectedCabinet.adresse}, ${selectedCabinet.commune}`,
      cabinetTelephone: selectedCabinet.telephone,
      praticienNom: doctor.nomComplet,
      praticienSpecialite: doctor.specialite,
      dateRdv: requestedSlot?.dateCreneau ?? addDaysIso(today, 1),
      heureDebut: requestedSlot?.heureDebut ?? '09:30',
      heureFin: requestedSlot?.heureFin ?? '10:00',
      motifLibelle: stringValue(body, 'motifLibelle', 'Consultation médicale'),
      patientNomComplet: `${stringValue(body, 'prenom', 'Awa')} ${stringValue(body, 'nom', 'Koné')}`,
      patientTelephone: stringValue(body, 'telephone', '+225 07 11 22 33 44'),
      smsStatut: 'ENVOYE',
      smsMessageInfo: 'Confirmation simulée, aucun SMS réel n’a été envoyé.',
      createdAt: new Date().toISOString(),
    };
    return ok(confirmation);
  }

  if (pathname === '/api/dashboard/overview') return ok(dashboardOverview(url.searchParams.get('period') ?? '7D'));
  if (pathname === '/api/admin/cabinet' && method === 'GET') return ok(publicCabinets[0]);
  if (pathname === '/api/admin/cabinet' && method === 'PUT') {
    Object.assign(publicCabinets[0], body);
    return ok(publicCabinets[0]);
  }
  if (pathname === '/api/admin/abonnement' && method === 'GET') {
    return ok(abonnement);
  }
  if (pathname === '/api/admin/abonnement/renouveler' && method === 'POST') {
    const months = numberFromBody(body, 'dureeMois', 12);
    const days = months * 30;
    abonnement = {
      ...abonnement,
      dateEcheance: addDaysIso(abonnement.dateEcheance, days),
      joursRestants: abonnement.joursRestants + days,
      renouvellements: [{
        id: nextId++,
        montantFcfa: numberFromBody(body, 'montantFcfa'),
        dureeMois: months,
        dateRenouvellement: new Date().toISOString(),
        enregistreParNom: 'Jean Koffi',
        reference: stringValue(body, 'reference') || null,
      }, ...abonnement.renouvellements],
    };
    return ok({ message: 'Renouvellement simulé.' });
  }
  if (pathname === '/api/admin/sms-logs') {
    const logs: SmsLogItem[] = [
      { id: 1, rendezVousId: 801, destinataireTelephone: patients[0].telephone, destinataireNom: patients[0].nomComplet, typeSms: 'RAPPEL', contenu: 'Rappel de votre rendez-vous demain.', statut: 'ENVOYE', passerelle: 'DEMO', erreurMessage: null, sentAt: new Date().toISOString(), createdAt: new Date().toISOString() },
    ];
    return ok(logs);
  }
  if (pathname === '/api/admin/onboarding-checklist') {
    if (method === 'PUT') demoChecklist = { ...demoChecklist, ...body } as OnboardingChecklist;
    return ok(demoChecklist);
  }
  if (pathname === '/api/admin/permissions') {
    if (method === 'PUT' && Array.isArray(body.rows)) {
      rolePermissions.splice(0, rolePermissions.length, ...(body.rows as RolePermissionRow[]));
    }
    return ok({ rows: rolePermissions });
  }
  if (pathname === '/api/admin/praticiens' && method === 'GET') return ok(praticiens.filter((item) => item.id < 10));
  if (pathname === '/api/admin/staff' && method === 'GET') return ok(staff);
  const resetPasswordMatch = pathname.match(/^\/api\/admin\/staff\/(\d+)\/reset-password$/);
  if (resetPasswordMatch && method === 'POST') {
    return ok({ message: 'Mot de passe de démonstration réinitialisé.' });
  }
  const staffMatch = pathname.match(/^\/api\/admin\/staff(?:\/(\d+))?$/);
  if (staffMatch && method !== 'GET') {
    const item = {
      id: Number(staffMatch[1]) || nextId++,
      nom: stringValue(body, 'nom', 'Nouveau'),
      prenom: stringValue(body, 'prenom', 'Collaborateur'),
      nomComplet: `${stringValue(body, 'prenom', 'Collaborateur')} ${stringValue(body, 'nom', 'Nouveau')}`,
      email: stringValue(body, 'email', 'demo@example.test'),
      telephone: stringValue(body, 'telephone', '+225 07 00 00 00 00'),
      roles: Array.isArray(body.roles) ? body.roles as Role[] : ['SECRETAIRE'],
      actif: true,
      praticienId: null,
      specialite: stringValue(body, 'specialite') || null,
      tarifConsultationFcfa: numberValue(body, 'tarifConsultationFcfa') || null,
    } satisfies StaffAccount;
    if (method === 'POST') staff.push(item);
    if (method === 'PUT') {
      const index = staff.findIndex((entry) => entry.id === item.id);
      if (index >= 0) staff[index] = item;
    }
    return ok(item);
  }
  if (pathname === '/api/admin/motifs' && method === 'GET') return ok(motifs);
  const motifMatch = pathname.match(/^\/api\/admin\/motifs(?:\/(\d+))?$/);
  if (motifMatch && method !== 'GET') {
    const id = Number(motifMatch[1]) || nextId++;
    const item = { id, libelle: stringValue(body, 'libelle', 'Nouveau motif'), dureeMinutes: numberValue(body, 'dureeMinutes', 30), tarifFcfa: numberValue(body, 'tarifFcfa', 15000) };
    if (method === 'POST') motifs.push(item);
    if (method === 'PUT') {
      const index = motifs.findIndex((entry) => entry.id === id);
      if (index >= 0) motifs[index] = item;
    }
    return ok(item);
  }
  if (pathname === '/api/admin/tarifs' && method === 'GET') return ok(tarifs);
  const tarifMatch = pathname.match(/^\/api\/admin\/tarifs(?:\/(\d+))?$/);
  if (tarifMatch && method !== 'GET') {
    const id = Number(tarifMatch[1]) || nextId++;
    const item = { id, code: stringValue(body, 'code', `ACTE-${nextId}`), libelle: stringValue(body, 'libelle', 'Nouvel acte'), tarifFcfa: numberValue(body, 'tarifFcfa', 10000) };
    if (method === 'POST') tarifs.push(item);
    if (method === 'PUT') {
      const index = tarifs.findIndex((entry) => entry.id === id);
      if (index >= 0) tarifs[index] = item;
    }
    return ok(item);
  }

  if (pathname === '/api/patients' && method === 'POST') {
    const patient = {
      id: nextId++,
      nom: stringValue(body, 'nom', 'Nouveau'),
      prenom: stringValue(body, 'prenom', 'Patient'),
      nomComplet: `${stringValue(body, 'prenom', 'Patient')} ${stringValue(body, 'nom', 'Nouveau')}`,
      telephone: stringValue(body, 'telephone', '+225 07 00 00 00 00'),
      email: stringValue(body, 'email') || null,
      dateNaissance: stringValue(body, 'dateNaissance') || null,
      sexe: (stringValue(body, 'sexe', 'F') as Patient['sexe']),
      adresse: stringValue(body, 'adresse') || null,
      assuranceNom: stringValue(body, 'assuranceNom') || null,
      assuranceNumero: stringValue(body, 'assuranceNumero') || null,
      rappelSmsActif: body.rappelSmsActif !== false,
      consentementDonnees: true,
      statut: 'ACTIF',
      derniereVisite: null,
    } satisfies Patient;
    patients = [patient, ...patients];
    return ok(patient);
  }
  if (pathname === '/api/patients' && method === 'GET') {
    const query = (url.searchParams.get('search') ?? '').toLowerCase();
    const status = url.searchParams.get('statut') ?? '';
    const filtered = patients.filter((item) =>
      `${item.nomComplet} ${item.telephone}`.toLowerCase().includes(query) && (!status || item.statut === status),
    );
    const size = Number(url.searchParams.get('size')) || 12;
    const page = Number(url.searchParams.get('page')) || 0;
    const content = filtered.slice(page * size, page * size + size);
    return ok({ content, totalPages: Math.max(1, Math.ceil(filtered.length / size)), totalElements: filtered.length });
  }
  const patientDetailMatch = pathname.match(/^\/api\/patients\/(\d+)$/);
  if (patientDetailMatch) {
    const id = Number(patientDetailMatch[1]);
    if (method === 'GET') return ok(patientDetail(id));
    if (method === 'PUT') {
      patients = patients.map((item) => item.id === id ? { ...item, ...body } as Patient : item);
      return ok(patientDetail(id).patient);
    }
  }

  if (pathname === '/api/agenda/rendez-vous' && method === 'GET') {
    const start = url.searchParams.get('start') ?? '';
    const end = url.searchParams.get('end') ?? '';
    const practitioner = Number(url.searchParams.get('praticienId')) || null;
    const status = url.searchParams.get('statut') ?? '';
    return ok(rendezVous.filter((item) =>
      (!start || item.dateRdv >= start) &&
      (!end || item.dateRdv <= end) &&
      (!practitioner || item.praticienId === practitioner) &&
      (!status || item.statut === status),
    ));
  }
  if (pathname === '/api/agenda/rendez-vous' && method === 'POST') {
    const patient = patients.find((item) => item.id === numberFromBody(body, 'patientId')) ?? patients[0];
    const slot = creneaux.find((item) => item.id === numberFromBody(body, 'creneauId')) ?? creneaux[0];
    const created = createRendezVous(nextId++, patient.id, slot.praticienId, slot.dateCreneau, slot.heureDebut, 'PLANIFIE');
    created.creneauId = slot.id;
    created.motifId = numberFromBody(body, 'motifId') || null;
    created.motifLibelle = motifs.find((item) => item.id === created.motifId)?.libelle ?? 'Consultation';
    created.notes = stringValue(body, 'notes') || null;
    rendezVous = [created, ...rendezVous];
    slot.placesReservees += 1;
    slot.placesRestantes = Math.max(0, slot.quota - slot.placesReservees);
    return ok(created);
  }
  if (pathname === '/api/agenda/creneaux' && method === 'GET') {
    const start = url.searchParams.get('start') ?? '';
    const end = url.searchParams.get('end') ?? '';
    const practitioner = Number(url.searchParams.get('praticienId')) || null;
    return ok(creneaux.filter((item) =>
      (!start || item.dateCreneau >= start) &&
      (!end || item.dateCreneau <= end) &&
      (!practitioner || item.praticienId === practitioner),
    ));
  }
  if (pathname === '/api/agenda/creneaux/generer' && method === 'POST') {
    const praticienId = numberFromBody(body, 'praticienId') || 3;
    const practitioner = catalog.praticiens.find((item) => item.id === praticienId) ?? catalog.praticiens[0];
    const date = stringValue(body, 'dateDebut', addDaysIso(today, 4));
    const start = stringValue(body, 'heureDebut', '09:00');
    const [hour, minute] = start.split(':').map(Number);
    const end = new Date(2000, 0, 1, hour, minute + numberFromBody(body, 'dureeMinutes', 30));
    creneaux.unshift({
      id: nextId++,
      praticienId,
      praticienNomComplet: practitioner.nomComplet,
      praticienCouleur: practitioner.couleurAgenda,
      dateCreneau: date,
      heureDebut: start,
      heureFin: `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`,
      quota: numberFromBody(body, 'quota', 2),
      placesReservees: 0,
      placesRestantes: numberFromBody(body, 'quota', 2),
      statut: 'OUVERT',
    });
    return ok({ message: 'Créneau de démonstration ajouté.' });
  }
  const appointmentMatch = pathname.match(/^\/api\/agenda\/rendez-vous\/(\d+)(?:\/(arrivee|annuler|rappel-sms))?$/);
  if (appointmentMatch) {
    const id = Number(appointmentMatch[1]);
    const action = appointmentMatch[2];
    if (action === 'rappel-sms') return ok({ message: 'Rappel de démonstration envoyé.' });
    rendezVous = rendezVous.map((item) => {
      if (item.id !== id) return item;
      if (action === 'arrivee') return { ...item, statut: 'ARRIVE', arriveA: new Date().toISOString() };
      if (action === 'annuler') return { ...item, statut: 'ANNULE' };
      return { ...item, ...body } as RendezVous;
    });
    return ok(rendezVous.find((item) => item.id === id));
  }
  const slotMatch = pathname.match(/^\/api\/agenda\/creneaux\/(\d+)$/);
  if (slotMatch && method === 'PATCH') {
    const id = Number(slotMatch[1]);
    creneaux = creneaux.map((item) => item.id === id
      ? { ...item, quota: numberFromBody(body, 'quota', item.quota), placesRestantes: Math.max(0, numberFromBody(body, 'quota', item.quota) - item.placesReservees) }
      : item);
    return ok(creneaux.find((item) => item.id === id));
  }

  if (pathname === '/api/medical/consultations' && method === 'GET') return ok(consultations);
  const consultationMatch = pathname.match(/^\/api\/medical\/dossiers\/patient\/(\d+)\/consultations$/);
  if (consultationMatch && method === 'POST') {
    const patientId = Number(consultationMatch[1]);
    const patient = patients.find((item) => item.id === patientId) ?? patients[0];
    const created: Consultation = {
      id: nextId++,
      dossierMedicalId: patient.id,
      patientId: patient.id,
      patientNomComplet: patient.nomComplet,
      praticienId: 3,
      praticienNomComplet: 'Dr Aminata Diallo',
      praticienSpecialite: 'Médecine générale',
      rendezVousId: numberFromBody(body, 'rendezVousId') || null,
      dateConsultation: new Date().toISOString(),
      typeConsultation: stringValue(body, 'typeConsultation') || null,
      tensionArterielle: stringValue(body, 'tensionArterielle') || null,
      poulsBpm: numberFromBody(body, 'poulsBpm') || null,
      temperatureC: stringValue(body, 'temperatureC') || null,
      poidsKg: stringValue(body, 'poidsKg') || null,
      motif: stringValue(body, 'motif', 'Consultation'),
      observations: stringValue(body, 'observations') || null,
      examenClinique: stringValue(body, 'examenClinique') || null,
      diagnostic: stringValue(body, 'diagnostic') || null,
      conduiteATenir: stringValue(body, 'conduiteATenir') || null,
      actesRealises: stringValue(body, 'actesRealises') || null,
      notesComplementaires: stringValue(body, 'notesComplementaires') || null,
    };
    consultations.unshift(created);
    return ok(created);
  }
  if (pathname.startsWith('/api/medical/dossiers/patient/')) {
    const id = Number(pathname.split('/').pop()) || profilePatientId;
    profilePatientId = id;
    return ok(makeMedicalDossier(id, body));
  }
  if (pathname === '/api/medical/documents' && method === 'GET') return ok(documents);
  if (pathname === '/api/medical/documents' && method === 'POST') {
    const item: DocumentMedical = {
      id: nextId++,
      patientId: numberFromBody(body, 'patientId') || 10,
      patientNomComplet: patients.find((entry) => entry.id === numberFromBody(body, 'patientId'))?.nomComplet ?? patients[0].nomComplet,
      praticienId: 3,
      praticienNomComplet: 'Dr Aminata Diallo',
      titre: stringValue(body, 'titre', 'Document de démonstration'),
      categorie: 'AUTRE',
      nomFichier: stringValue(body, 'nomFichier', 'document-demo.pdf'),
      tailleLabel: '120 Ko',
      resume: stringValue(body, 'resume') || null,
      dateDocument: new Date().toISOString(),
    };
    documents.unshift(item);
    return ok(item);
  }
  if (pathname === '/api/medical/ordonnances' && method === 'GET') return ok(ordonnances);
  if (pathname === '/api/medical/ordonnances' && method === 'POST') {
    const item = createOrdonnance(body);
    ordonnances.unshift(item);
    return ok(item);
  }
  const signMatch = pathname.match(/^\/api\/medical\/ordonnances\/(\d+)\/signer$/);
  if (signMatch && method === 'POST') {
    ordonnances = ordonnances.map((item) => item.id === Number(signMatch[1])
      ? { ...item, signee: true, dateSignature: new Date().toISOString() }
      : item);
    return ok(ordonnances.find((item) => item.id === Number(signMatch[1])));
  }

  if (pathname === '/api/facturation/factures' && method === 'GET') {
    const search = (url.searchParams.get('search') ?? '').toLowerCase();
    const status = url.searchParams.get('statut') ?? '';
    return ok(factures.filter((item) =>
      `${item.numeroFacture} ${item.patientNomComplet}`.toLowerCase().includes(search) &&
      (!status || item.statut === status),
    ));
  }
  if (pathname === '/api/facturation/factures' && method === 'POST') {
    const invoice = makeInvoice(body);
    factures.unshift(invoice);
    return ok(invoice);
  }
  const invoicePaymentMatch = pathname.match(/^\/api\/facturation\/factures\/(\d+)\/paiements$/);
  if (invoicePaymentMatch && method === 'POST') {
    const id = Number(invoicePaymentMatch[1]);
    let updated: Facture | undefined;
    factures = factures.map((invoice) => {
      if (invoice.id !== id) return invoice;
      const payment: Paiement = {
        id: nextId++,
        factureId: id,
        numeroFacture: invoice.numeroFacture,
        patientNomComplet: invoice.patientNomComplet,
        montantFcfa: numberFromBody(body, 'montantFcfa'),
        modePaiement: stringValue(body, 'modePaiement', 'ESPECES') as Paiement['modePaiement'],
        referenceTransaction: stringValue(body, 'referenceTransaction') || null,
        datePaiement: new Date().toISOString(),
        enregistreParNom: 'Serge Yao',
        notes: stringValue(body, 'notes') || null,
      };
      paiements.unshift(payment);
      const montantPayeFcfa = invoice.montantPayeFcfa + payment.montantFcfa;
      updated = {
        ...invoice,
        montantPayeFcfa,
        resteAPayerFcfa: Math.max(0, invoice.montantTotalFcfa - montantPayeFcfa),
        statut: montantPayeFcfa >= invoice.montantTotalFcfa ? 'PAYEE' : 'EN_ATTENTE',
        paiements: [payment, ...invoice.paiements],
      };
      return updated;
    });
    return updated ? ok(updated) : fail(404, 'INVOICE_NOT_FOUND', 'Facture de démonstration introuvable.');
  }
  if (pathname === '/api/facturation/paiements') return ok(paiements);
  const caisseJourMatch = pathname.match(/^\/api\/facturation\/caisse\/jour$/);
  if (caisseJourMatch) return ok(cashSummary(url.searchParams.get('date') ?? today));
  if (pathname === '/api/facturation/caisse/clotures' && method === 'GET') {
    const summary = cashSummary(today);
    return ok(summary.cloture ? [summary.cloture] : []);
  }
  if (pathname.startsWith('/api/facturation/caisse/cloturer') && method === 'POST') {
    dayClosed = true;
    return ok(cashSummary(url.searchParams.get('date') ?? today));
  }
  if (/^\/api\/facturation\/caisse\/clotures\/\d+\/reouvrir$/.test(pathname) && method === 'POST') {
    dayClosed = false;
    return ok(cashSummary(today));
  }

  if (pathname.startsWith('/api/super-admin/establishments/') && pathname.endsWith('/map-profile')) {
    const id = Number(pathname.split('/')[4]) || 1;
    if (method === 'PUT') {
      mapProfiles[id] = { ...mapProfile(id), ...body, cabinetId: id } as MapProfileSettings;
    }
    return ok(mapProfile(id));
  }
  if (pathname === '/api/super-admin/dashboard') {
    const demandes = demoDossiers();
    return ok({
      etablissementsActifs: establishmentRows.filter((item) => item.actif).length,
      dossiersEnAttente: demandes.filter((item) => item.statut !== 'APPROUVE').length,
      revenusAbonnementsFcfa: 720000,
      ticketsOuverts: supportTickets.filter((item) => item.statut !== 'RESOLU').length,
      totalUtilisateurs: platformUsers.length,
      dernieresDemandes: demandes,
      repartitionParVille: [{ ville: 'Abidjan', count: 5 }, { ville: 'Bingerville', count: 1 }],
    });
  }
  if (pathname === '/api/super-admin/platform-settings' && method === 'GET') return ok(platformSettings);
  if (pathname === '/api/super-admin/platform-settings' && method === 'PUT') {
    platformSettings = {
      cabinetRegistrationEnabled: Boolean(body.cabinetRegistrationEnabled),
      supportEmail: stringValue(body, 'supportEmail', platformSettings.supportEmail),
      updatedAt: new Date().toISOString(),
    };
    return ok(platformSettings);
  }
  if (pathname === '/api/super-admin/establishments') return ok(establishmentRows);
  if (pathname === '/api/super-admin/verifications') return ok(demoVerificationOverview(url.searchParams.get('statut') ?? ''));
  const establishmentDossierMatch = pathname.match(/^\/api\/super-admin\/establishments\/(\d+)\/dossier$/);
  if (establishmentDossierMatch) {
    const id = Number(establishmentDossierMatch[1]);
    return ok(demoDossiers().find((item) => item.cabinetId === id || item.id === id) ?? dossier);
  }
  const verificationDecisionMatch = pathname.match(/^\/api\/super-admin\/verifications\/(\d+)\/decision$/);
  if (verificationDecisionMatch && method === 'POST') {
    const id = Number(verificationDecisionMatch[1]);
    const updatedStatus = stringValue(body, 'statut', 'APPROUVE') as StatutDossierCabinet;
    const selected = demoDossiers().find((item) => item.id === id);
    if (!selected) return fail(404, 'DOSSIER_NOT_FOUND', 'Dossier de démonstration introuvable.');
    const updated = { ...selected, statut: updatedStatus, motifDecision: stringValue(body, 'motif') || null };
    if (dossier.id === id) dossier = updated;
    else if (pendingDossier?.id === id) pendingDossier = updated;
    else if (missingDossier?.id === id) missingDossier = updated;
    registeredDossiers = registeredDossiers.map((item) => item.id === id ? updated : item);
    return ok(updated);
  }
  if (pathname === '/api/super-admin/users' && method === 'GET') return ok(platformUsers);
  const toggleUserMatch = pathname.match(/^\/api\/super-admin\/users\/(\d+)\/toggle$/);
  if (toggleUserMatch && method === 'PATCH') {
    const id = Number(toggleUserMatch[1]);
    platformUsers = platformUsers.map((item) => item.id === id ? { ...item, actif: !item.actif } : item);
    const updated = getUserById(id);
    return updated ? ok(updated) : fail(404, 'USER_NOT_FOUND', 'Utilisateur de démonstration introuvable.');
  }
  if (pathname === '/api/super-admin/plans' && method === 'GET') return ok(plans);
  const planMatch = pathname.match(/^\/api\/super-admin\/plans\/(\d+)$/);
  if (planMatch && method === 'PUT') {
    const id = Number(planMatch[1]);
    const updated = plans.find((item) => item.id === id);
    if (updated) Object.assign(updated, body);
    return updated ? ok(updated) : fail(404, 'PLAN_NOT_FOUND', 'Formule de démonstration introuvable.');
  }
  if (pathname === '/api/super-admin/payments') {
    const payments: PlatformPayment[] = [
      { id: 1, reference: 'PAY-2026-0601', cabinetId: 1, etablissementNom: cabinet.nom, planNom: 'Cabinet Essentiel', moyenPaiement: 'ORANGE_MONEY', montantFcfa: 350000, statut: 'VALIDE', dateTransaction: new Date().toISOString() },
      { id: 2, reference: 'PAY-2026-0602', cabinetId: 2, etablissementNom: 'Clinique Sainte-Marie Marcory', planNom: 'Cabinet Essentiel', moyenPaiement: 'WAVE', montantFcfa: 350000, statut: 'EN_ATTENTE', dateTransaction: addDaysIso(today, -1) },
    ];
    return ok(payments);
  }
  if (pathname === '/api/super-admin/stats') {
    const stats: PlatformStats = {
      totalConsultationsPlateforme: 12840,
      patientsUniquesPlateforme: 5280,
      totalEtablissements: establishmentRows.length,
      repartitionVilles: [{ ville: 'Abidjan', count: 5 }, { ville: 'Bingerville', count: 1 }],
      activiteMensuelle: [
        { mois: 'Jan', consultations: 620, nouveauxCabinets: 2, revenusFcfa: 350000 },
        { mois: 'Fév', consultations: 740, nouveauxCabinets: 3, revenusFcfa: 470000 },
        { mois: 'Mar', consultations: 810, nouveauxCabinets: 1, revenusFcfa: 520000 },
      ],
    };
    return ok(stats);
  }
  if (pathname === '/api/super-admin/tickets' && method === 'GET') return ok(supportTickets);
  const ticketMatch = pathname.match(/^\/api\/super-admin\/tickets\/(\d+)\/resolve$/);
  if (ticketMatch && method === 'POST') {
    const id = Number(ticketMatch[1]);
    supportTickets = supportTickets.map((item) => item.id === id
      ? { ...item, statut: 'RESOLU', reponseAdmin: stringValue(body, 'reponseAdmin'), resolvedAt: new Date().toISOString() }
      : item);
    return ok(supportTickets.find((item) => item.id === id));
  }

  return fail(501, 'UI_TEST_ACTION_NOT_CONFIGURED', `Action locale non configurée : ${method} ${pathname}`);
}

function numberFromBody(body: Record<string, unknown>, key: string, fallback = 0): number {
  return numberValue(body, key, fallback);
}

function makeMedicalDossier(patientId: number, patch: Record<string, unknown> = {}): DossierMedicalDetail {
  const patient = patients.find((item) => item.id === patientId) ?? patients[0];
  const patientConsultations = consultations.filter((item) => item.patientId === patientId);
  return {
    id: patientId,
    patient,
    groupeSanguin: stringValue(patch, 'groupeSanguin', 'O+'),
    antecedents: stringValue(patch, 'antecedents', 'Suivi médical préventif.'),
    allergies: stringValue(patch, 'allergies', 'Aucune allergie connue.'),
    notesGenerales: stringValue(patch, 'notesGenerales', 'Dossier de démonstration.'),
    consultations: patientConsultations.length > 0 ? patientConsultations : consultations,
    ordonnances: ordonnances.filter((item) => item.patientId === patientId),
    documents: documents.filter((item) => item.patientId === patientId),
    accesAudit: [
      { id: 1, patientId, utilisateurNom: 'Dr Aminata Diallo', utilisateurRoles: 'PRATICIEN', action: 'CONSULTATION_DOSSIER', details: 'Consultation de test.', dateAcces: new Date().toISOString() },
    ],
  };
}
