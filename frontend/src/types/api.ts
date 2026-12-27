export type Role = 'PATIENT' | 'SECRETAIRE' | 'CAISSIERE' | 'PRATICIEN' | 'RESPONSABLE' | 'SUPER_ADMIN';
export type Sexe = 'M' | 'F' | 'AUTRE';
export type StatutCreneau = 'OUVERT' | 'COMPLET' | 'FERME';
export type StatutRendezVous = 'PLANIFIE' | 'ARRIVE' | 'EN_CONSULTATION' | 'TERMINE' | 'ANNULE' | 'EN_RETARD';
export type SourceReservation = 'EN_LIGNE' | 'SECRETARIAT';
export type StatutFacture = 'EN_ATTENTE' | 'PAYEE' | 'EN_RETARD';
export type ModePaiement = 'ESPECES' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'WAVE' | 'CARTE_BANCAIRE';
export type StatutAbonnement = 'ESSAI' | 'ACTIF' | 'EXPIRE';
export type StatutSms = 'NON_CONFIGURE' | 'EN_ATTENTE' | 'ENVOYE' | 'ECHEC';
export type TypeSms = 'CONFIRMATION' | 'RAPPEL' | 'CODE_VERIFICATION';
export type CategorieDocumentMedical = 'BIOLOGIE' | 'IMAGERIE' | 'CERTIFICAT' | 'AUTRE';
export type StatutDossierCabinet =
  | 'SOUMIS'
  | 'EN_VERIFICATION'
  | 'DOCUMENTS_MANQUANTS'
  | 'COMPLEMENT_DEMANDE'
  | 'APPROUVE'
  | 'REJETE'
  | 'SUSPENDU';
export type TypePromoteur = 'MORALE' | 'PHYSIQUE';
export type StatutDocumentDossier = 'EN_ATTENTE' | 'DEPOSE' | 'VALIDE' | 'A_REMPLACER';

export interface UserProfile {
  id: number;
  cabinetId: number | null;
  cabinetSlug: string | null;
  cabinetNom: string;
  nom: string;
  prenom: string;
  nomComplet: string;
  email: string;
  telephone: string;
  roles: Role[];
  praticienId: number | null;
  patientId: number | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInMs: number;
  user: UserProfile;
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  category: 'rdv' | 'plateforme' | 'info';
  createdAt: string;
  read: boolean;
  actionTo: string | null;
}

export interface PlatformSettings {
  cabinetRegistrationEnabled: boolean;
  supportEmail: string;
  updatedAt: string;
}

export interface PublicPlatformSettings {
  cabinetRegistrationEnabled: boolean;
  supportEmail: string;
}

export interface CabinetSummary {
  id: number;
  slug: string;
  nom: string;
  slogan: string;
  adresse: string;
  commune: string;
  telephone: string;
  email: string;
  horaires: string;
  logoUrl: string | null;
  nombrePraticiens: number;
}

export interface PublicEstablishmentMapEntry {
  id: number;
  slug: string;
  nom: string;
  description: string;
  categorie: string;
  adresse: string;
  commune: string;
  latitude: number;
  longitude: number;
  imageUrl: string | null;
  specialitePrincipale: string;
  specialites: string[];
}

export interface MapProfileSettings {
  cabinetId: number;
  latitude: number | null;
  longitude: number | null;
  coordonneesValidees: boolean;
  profilPublie: boolean;
  actif: boolean;
  dossierStatut: StatutDossierCabinet;
}

export interface PraticienPublic {
  id: number;
  nom: string;
  prenom: string;
  nomComplet: string;
  specialite: string;
  bio: string | null;
  numeroOrdre: string | null;
  tarifConsultationFcfa: number;
  couleurAgenda: string;
}

export interface MotifPublic {
  id: number;
  libelle: string;
  dureeMinutes: number;
  tarifFcfa: number;
}

export interface TarifPublic {
  id: number;
  code: string;
  libelle: string;
  tarifFcfa: number;
}

export interface CabinetPortal {
  cabinet: CabinetSummary;
  praticiens: PraticienPublic[];
  motifs: MotifPublic[];
  tarifs: TarifPublic[];
}

export interface PublicDiscoveryCabinet {
  id: number;
  slug: string;
  nom: string;
  slogan: string;
  typeEtablissement: string;
  specialitePrincipale: string;
  adresse: string;
  commune: string;
  ville: string;
  telephone: string;
  email: string;
  horaires: string;
  logoUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  nombrePraticiens: number;
  specialites: string[];
}

export interface PublicDiscoveryDoctor {
  id: number;
  nom: string;
  prenom: string;
  nomComplet: string;
  specialite: string;
  bio: string | null;
  numeroOrdre: string | null;
  tarifConsultationFcfa: number;
  couleurAgenda: string;
  cabinetId: number;
  cabinetSlug: string;
  cabinetNom: string;
  typeEtablissement: string;
  adresse: string;
  commune: string;
  ville: string;
  prochainsCreneaux: CreneauPublic[];
}

export interface PublicDiscoveryCatalog {
  cabinets: PublicDiscoveryCabinet[];
  praticiens: PublicDiscoveryDoctor[];
  specialites: string[];
  communes: string[];
  typesEtablissement: string[];
}

export interface PublicDoctorDetail {
  praticien: PublicDiscoveryDoctor;
  cabinet: PublicDiscoveryCabinet;
  motifs: MotifPublic[];
  tarifs: TarifPublic[];
  creneaux: CreneauPublic[];
}

export interface UpdateMyPatientProfileRequest {
  email?: string | null;
  dateNaissance?: string | null;
  sexe?: Sexe | null;
  adresse?: string | null;
  assuranceNom?: string | null;
  assuranceNumero?: string | null;
  rappelSmsActif?: boolean;
}

export interface CreneauPublic {
  id: number;
  praticienId: number;
  praticienNom: string;
  dateCreneau: string;
  heureDebut: string;
  heureFin: string;
  quota: number;
  placesReservees: number;
  placesRestantes: number;
  statut: StatutCreneau;
}

export interface PublicBookingConfirmation {
  rendezVousId: number;
  reference: string;
  cabinetNom: string;
  cabinetAdresse: string;
  cabinetTelephone: string;
  praticienNom: string;
  praticienSpecialite: string;
  dateRdv: string;
  heureDebut: string;
  heureFin: string;
  motifLibelle: string;
  patientNomComplet: string;
  patientTelephone: string;
  smsStatut: string;
  smsMessageInfo: string;
  createdAt: string;
}

export interface SendSmsCodeResponse {
  message: string;
  statutSms: string;
  devCodePreview: string | null;
  expiresInSeconds: number;
}

export interface Patient {
  id: number;
  nom: string;
  prenom: string;
  nomComplet: string;
  telephone: string;
  email: string | null;
  dateNaissance: string | null;
  sexe: Sexe | null;
  adresse: string | null;
  assuranceNom: string | null;
  assuranceNumero: string | null;
  rappelSmsActif: boolean;
  consentementDonnees: boolean;
  statut: string;
  derniereVisite: string | null;
}

export interface RendezVous {
  id: number;
  patientId: number;
  patientNomComplet: string;
  patientTelephone: string;
  praticienId: number;
  praticienNomComplet: string;
  praticienSpecialite: string;
  praticienCouleur: string;
  creneauId: number;
  motifId: number | null;
  motifLibelle: string;
  dateRdv: string;
  heureDebut: string;
  heureFin: string;
  statut: StatutRendezVous;
  source: SourceReservation;
  notes: string | null;
  rappelEnvoye: boolean;
  factureId: number | null;
  factureStatut: string | null;
  arriveA: string | null;
  termineA: string | null;
}

export interface Disponibilite {
  id: number;
  praticienId: number;
  praticienNomComplet: string;
  dateDisponibilite: string;
  heureDebut: string;
  heureFin: string;
  dureeCreneauMinutes: number;
  note: string | null;
}

export interface CreneauPro {
  id: number;
  praticienId: number;
  praticienNomComplet: string;
  praticienCouleur: string;
  dateCreneau: string;
  heureDebut: string;
  heureFin: string;
  quota: number;
  placesReservees: number;
  placesRestantes: number;
  statut: StatutCreneau;
}

export interface AccesDossier {
  id: number;
  patientId: number;
  utilisateurNom: string;
  utilisateurRoles: string;
  action: string;
  details: string | null;
  dateAcces: string;
}

export interface PatientAdminDetail {
  patient: Patient;
  rendezVous: RendezVous[];
  accesDossier: AccesDossier[];
}

export interface Consultation {
  id: number;
  dossierMedicalId: number;
  patientId: number;
  patientNomComplet: string;
  praticienId: number;
  praticienNomComplet: string;
  praticienSpecialite: string;
  rendezVousId: number | null;
  dateConsultation: string;
  typeConsultation: string | null;
  tensionArterielle: string | null;
  poulsBpm: number | null;
  temperatureC: string | null;
  poidsKg: string | null;
  motif: string;
  observations: string | null;
  examenClinique: string | null;
  diagnostic: string | null;
  conduiteATenir: string | null;
  actesRealises: string | null;
  notesComplementaires: string | null;
}

export interface LigneOrdonnance {
  id: number;
  ordre: number;
  medicament: string;
  posologie: string;
  duree: string;
  instructions: string | null;
}

export interface Ordonnance {
  id: number;
  numeroOrdonnance: string;
  dossierMedicalId: number;
  patientId: number;
  patientNomComplet: string;
  patientDateNaissance: string | null;
  patientTelephone: string;
  consultationId: number | null;
  praticienId: number;
  praticienNomComplet: string;
  praticienSpecialite: string;
  praticienNumeroOrdre: string | null;
  cabinetNom: string;
  cabinetAdresse: string;
  cabinetTelephone: string;
  dateOrdonnance: string;
  signee: boolean;
  dateSignature: string | null;
  instructionsGenerales: string | null;
  lignes: LigneOrdonnance[];
}

export interface DocumentMedical {
  id: number;
  patientId: number;
  patientNomComplet: string;
  praticienId: number | null;
  praticienNomComplet: string;
  titre: string;
  categorie: CategorieDocumentMedical;
  nomFichier: string;
  tailleLabel: string;
  resume: string | null;
  dateDocument: string;
}

export interface DossierMedicalDetail {
  id: number;
  patient: Patient;
  groupeSanguin: string | null;
  antecedents: string | null;
  allergies: string | null;
  notesGenerales: string | null;
  consultations: Consultation[];
  ordonnances: Ordonnance[];
  documents: DocumentMedical[];
  accesAudit: AccesDossier[];
}

export interface LigneFacture {
  id: number;
  libelle: string;
  quantite: number;
  prixUnitaireFcfa: number;
  montantLigneFcfa: number;
}

export interface Paiement {
  id: number;
  factureId: number;
  numeroFacture: string;
  patientNomComplet: string;
  montantFcfa: number;
  modePaiement: ModePaiement;
  referenceTransaction: string | null;
  datePaiement: string;
  enregistreParNom: string;
  notes: string | null;
}

export interface Facture {
  id: number;
  numeroFacture: string;
  patientId: number;
  patientNomComplet: string;
  patientTelephone: string;
  rendezVousId: number | null;
  dateEmission: string;
  dateEcheance: string;
  montantBrutFcfa: number;
  couvertureAssuranceLibelle: string | null;
  tauxCouverturePct: number;
  montantCouvertureFcfa: number;
  montantTotalFcfa: number;
  montantPayeFcfa: number;
  resteAPayerFcfa: number;
  statut: StatutFacture;
  notes: string | null;
  lignes: LigneFacture[];
  paiements: Paiement[];
}

export interface ClotureJournee {
  id: number;
  dateCloture: string;
  totalEspecesFcfa: number;
  totalOrangeMoneyFcfa: number;
  totalMtnMomoFcfa: number;
  totalWaveFcfa: number;
  totalCarteBancaireFcfa: number;
  totalGeneralFcfa: number;
  nombrePaiements: number;
  especesCompteesFcfa: number | null;
  ecartFcfa: number;
  notesCloture: string | null;
  clotureParNom: string;
  verrouillee: boolean;
  motifReouverture: string | null;
  reouverteParNom: string | null;
  dateReouverture: string | null;
  createdAt: string;
}

export interface CaisseJourSummary {
  date: string;
  totalEncaisseFcfa: number;
  totalEspecesFcfa: number;
  totalOrangeMoneyFcfa: number;
  totalMtnMomoFcfa: number;
  totalWaveFcfa: number;
  totalCarteBancaireFcfa: number;
  nombrePaiements: number;
  facturesRestantesCount: number;
  facturesRestantesMontantFcfa: number;
  journeeCloturee: boolean;
  cloture: ClotureJournee | null;
  paiementsDuJour: Paiement[];
}

export interface KpiMetric {
  value: number;
  formattedValue: string;
  deltaPercent: number;
  subtitle: string;
}

export interface DashboardOverview {
  period: string;
  cabinetNom: string;
  abonnementStatut: StatutAbonnement;
  joursRestantsAbonnement: number;
  rdvAujourdHui: KpiMetric;
  patientsRecus: KpiMetric;
  patientsEnAttente: KpiMetric;
  chiffreAffairesJour: KpiMetric;
  facturesImpayees: KpiMetric;
  tauxAbsence: KpiMetric;
  evolutionCa: { label: string; value: number; secondaryValue: number }[];
  consultationsParJour: { label: string; value: number; secondaryValue: number }[];
  repartitionPraticiens: { praticienNom: string; specialite: string; couleur: string; consultations: number }[];
  repartitionPaiements: { mode: string; label: string; montantFcfa: number; count: number }[];
  presenceVsAbsence: { label: string; value: number; secondaryValue: number }[];
  activiteRecente: { type: string; titre: string; description: string; timestamp: string }[];
  prochainsRendezVous: RendezVous[];
}

export interface StaffAccount {
  id: number;
  nom: string;
  prenom: string;
  nomComplet: string;
  email: string;
  telephone: string;
  roles: Role[];
  actif: boolean;
  praticienId: number | null;
  specialite: string | null;
  tarifConsultationFcfa: number | null;
}

export interface AbonnementDetail {
  id: number;
  statut: StatutAbonnement;
  tarifAnnuelFcfa: number;
  dateDebut: string;
  dateFinEssai: string;
  dateEcheance: string;
  joursRestants: number;
  lectureSeule: boolean;
  renouvellements: {
    id: number;
    montantFcfa: number;
    dureeMois: number;
    dateRenouvellement: string;
    enregistreParNom: string;
    reference: string | null;
  }[];
}

export interface SmsLogItem {
  id: number;
  rendezVousId: number | null;
  destinataireTelephone: string;
  destinataireNom: string | null;
  typeSms: TypeSms;
  contenu: string;
  statut: StatutSms;
  passerelle: string | null;
  erreurMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

// Onboarding & Super Admin
export interface CabinetDocumentDto {
  id: number;
  codeType: string;
  libelle: string;
  description: string | null;
  nomFichier: string | null;
  tailleLabel: string | null;
  contentType: string | null;
  fichierDisponible: boolean;
  statut: StatutDocumentDossier;
  commentaire: string | null;
}

export interface CabinetDossierHistoryDto {
  id: number;
  evenement: string;
  auteur: string;
  details: string | null;
  dateEvenement: string;
}

export interface CabinetDossierDetail {
  id: number;
  cabinetId: number;
  cabinetSlug: string;
  cabinetNom: string;
  typeEtablissement: string;
  specialitePrincipale: string;
  adresse: string;
  commune: string;
  ville: string;
  telephonePro: string;
  emailPro: string;
  horaires: string | null;
  dateCreationEtablissement: string | null;
  responsableMedicoLegal: string | null;
  numeroDossier: string;
  statut: StatutDossierCabinet;
  typePromoteur: TypePromoteur;
  raisonSociale: string | null;
  formeJuridique: string | null;
  numeroRccm: string | null;
  numeroDfe: string | null;
  representantLegal: string | null;
  promoteurNom: string | null;
  promoteurTelephone: string | null;
  promoteurEmail: string | null;
  promoteurCni: string | null;
  numeroOrdre: string | null;
  cguAcceptees: boolean;
  cguAccepteesLe: string | null;
  passwordAccountActivated: boolean;
  motifDecision: string | null;
  verifiePar: string | null;
  dateSoumission: string;
  dateDecision: string | null;
  documents: CabinetDocumentDto[];
  history: CabinetDossierHistoryDto[];
}

export interface OnboardingChecklist {
  infoOk: boolean;
  horairesOk: boolean;
  equipeOk: boolean;
  tarifsOk: boolean;
  completedCount: number;
  totalCount: number;
}

export interface RolePermissionRow {
  key: string;
  label: string;
  admin: boolean;
  praticien: boolean;
  secretaire: boolean;
  caissiere: boolean;
}

export interface SuperAdminDashboard {
  etablissementsActifs: number;
  dossiersEnAttente: number;
  revenusAbonnementsFcfa: number;
  ticketsOuverts: number;
  totalUtilisateurs: number;
  dernieresDemandes: CabinetDossierDetail[];
  repartitionParVille: { ville: string; count: number }[];
}

export interface EstablishmentRow {
  cabinetId: number;
  slug: string;
  nom: string;
  typeEtablissement: string;
  specialitePrincipale: string;
  ville: string;
  commune: string;
  telephone: string;
  email: string;
  actif: boolean;
  planNom: string;
  abonnementStatut: StatutAbonnement;
  dateEcheance: string;
  nombrePraticiens: number;
  nombrePatients: number;
  numeroDossier: string | null;
  dossierStatut: StatutDossierCabinet;
}

export interface VerificationOverview {
  kpis: {
    total: number;
    soumis: number;
    enVerification: number;
    documentsManquants: number;
    approuves: number;
    rejetes: number;
  };
  dossiers: CabinetDossierDetail[];
}

export interface PlatformUser {
  id: number;
  nomComplet: string;
  email: string;
  telephone: string;
  roles: Role[];
  cabinetId: number | null;
  cabinetNom: string;
  actif: boolean;
}

export interface SubscriptionPlan {
  id: number;
  code: string;
  nom: string;
  tarifMensuelFcfa: number;
  tarifAnnuelFcfa: number;
  maxPraticiens: number;
  description: string;
  badgeLabel: string | null;
  activeEstablishmentsCount: number;
}

export interface PlatformPayment {
  id: number;
  reference: string;
  cabinetId: number;
  etablissementNom: string;
  planNom: string;
  moyenPaiement: string;
  montantFcfa: number;
  statut: 'VALIDE' | 'EN_ATTENTE' | 'ECHOUE';
  dateTransaction: string;
}

export interface PlatformStats {
  totalConsultationsPlateforme: number;
  patientsUniquesPlateforme: number;
  totalEtablissements: number;
  repartitionVilles: { ville: string; count: number }[];
  activiteMensuelle: { mois: string; consultations: number; nouveauxCabinets: number; revenusFcfa: number }[];
}

export interface SupportTicket {
  id: number;
  reference: string;
  cabinetId: number | null;
  etablissementNom: string;
  sujet: string;
  message: string | null;
  priorite: 'NORMALE' | 'HAUTE' | 'URGENTE';
  statut: 'OUVERT' | 'EN_COURS' | 'RESOLU';
  demandeurEmail: string | null;
  reponseAdmin: string | null;
  createdAt: string;
  resolvedAt: string | null;
}
