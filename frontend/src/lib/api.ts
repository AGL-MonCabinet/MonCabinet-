import { DEMO_MODE_ENABLED, DEMO_PATIENT_ACCESS_TOKEN, useAuthStore } from '../stores/authStore';
import { useNetworkStore } from '../stores/networkStore';
import {
  AuthResponse,
  DocumentMedical,
  DossierMedicalDetail,
  Ordonnance,
  Patient,
  PatientAdminDetail,
  RendezVous,
} from '../types/api';
import { addDaysIso, todayIso } from './format';
import {
  buildDemoDiscoveryCatalog,
  buildDemoDoctorDetail,
  buildDemoSlotsForDoctor,
} from './patientDiscovery';

const API_BASE = import.meta.env.VITE_API_URL || '';

const demoState: {
  patient: Patient;
  rendezVous: RendezVous[];
  rappelSmsActif: boolean;
} = {
  rappelSmsActif: true,
  patient: {
    id: 10,
    nom: 'Koné',
    prenom: 'Awa',
    nomComplet: 'Awa Koné',
    telephone: '+225 07 48 12 34 56',
    email: 'awa.kone@exemple.ci',
    dateNaissance: '1992-04-14',
    sexe: 'F',
    adresse: 'Cocody Angré, Abidjan',
    assuranceNom: 'MUGEF-CI',
    assuranceNumero: 'MG-88412',
    rappelSmsActif: true,
    consentementDonnees: true,
    statut: 'ACTIF',
    derniereVisite: addDaysIso(todayIso(), -12),
  },
  rendezVous: [
    {
      id: 501,
      patientId: 10,
      patientNomComplet: 'Awa Koné',
      patientTelephone: '+225 07 11 22 33 44',
      praticienId: 3,
      praticienNomComplet: 'Dr Aminata Diallo',
      praticienSpecialite: 'Médecine générale',
      praticienCouleur: '#1B787B',
      creneauId: 7301,
      motifId: 1,
      motifLibelle: 'Consultation médecine générale',
      dateRdv: addDaysIso(todayIso(), 2),
      heureDebut: '09:30',
      heureFin: '10:00',
      statut: 'PLANIFIE',
      source: 'EN_LIGNE',
      notes: 'Bilan annuel et renouvellement ordonnance',
      rappelEnvoye: false,
      factureId: null,
      factureStatut: null,
      arriveA: null,
      termineA: null,
    },
    {
      id: 502,
      patientId: 10,
      patientNomComplet: 'Awa Koné',
      patientTelephone: '+225 07 11 22 33 44',
      praticienId: 3,
      praticienNomComplet: 'Dr Aminata Diallo',
      praticienSpecialite: 'Médecine générale',
      praticienCouleur: '#1B787B',
      creneauId: 7302,
      motifId: 2,
      motifLibelle: 'Suivi médical & tension',
      dateRdv: addDaysIso(todayIso(), -12),
      heureDebut: '14:00',
      heureFin: '14:30',
      statut: 'TERMINE',
      source: 'EN_LIGNE',
      notes: 'Tension stable, poursuite du traitement préventif.',
      rappelEnvoye: true,
      factureId: 80,
      factureStatut: 'PAYEE',
      arriveA: null,
      termineA: null,
    },
    {
      id: 503,
      patientId: 10,
      patientNomComplet: 'Awa Koné',
      patientTelephone: '+225 07 11 22 33 44',
      praticienId: 6,
      praticienNomComplet: 'Dr Jean-Luc Kouamé',
      praticienSpecialite: 'Cardiologie',
      praticienCouleur: '#0F766E',
      creneauId: 7601,
      motifId: 1,
      motifLibelle: 'Bilan cardiovasculaire & ECG',
      dateRdv: addDaysIso(todayIso(), -45),
      heureDebut: '10:30',
      heureFin: '11:00',
      statut: 'TERMINE',
      source: 'EN_LIGNE',
      notes: 'ECG normal, contrôle annuel recommandé.',
      rappelEnvoye: true,
      factureId: 64,
      factureStatut: 'PAYEE',
      arriveA: null,
      termineA: null,
    },
  ],
};

function getDemoOrdonnances(): Ordonnance[] {
  return [
    {
      id: 201,
      numeroOrdonnance: 'ORD-2026-1128',
      dossierMedicalId: 10,
      patientId: 10,
      patientNomComplet: demoState.patient.nomComplet,
      patientDateNaissance: demoState.patient.dateNaissance,
      patientTelephone: demoState.patient.telephone,
      consultationId: 301,
      praticienId: 3,
      praticienNomComplet: 'Dr Aminata Diallo',
      praticienSpecialite: 'Médecine générale',
      praticienNumeroOrdre: 'ONMCI-2016-1142',
      cabinetNom: 'Cabinet Médical Horizon',
      cabinetAdresse: 'Boulevard François Mitterrand, Riviera 2, Cocody',
      cabinetTelephone: '+225 27 22 44 80 10',
      dateOrdonnance: addDaysIso(todayIso(), -12),
      signee: true,
      dateSignature: new Date(Date.now() - 86400000 * 12).toISOString(),
      instructionsGenerales: 'Prendre les comprimés après les repas avec un grand verre d’eau.',
      lignes: [
        {
          id: 1,
          ordre: 1,
          medicament: 'Paracétamol 1000 mg',
          posologie: '1 comprimé matin et soir',
          duree: '5 jours',
          instructions: 'En cas de douleur ou fièvre',
        },
        {
          id: 2,
          ordre: 2,
          medicament: 'Vitamine C 500 mg',
          posologie: '1 comprimé le matin',
          duree: '15 jours',
          instructions: 'Pendant le petit-déjeuner',
        },
      ],
    },
  ];
}

function getDemoDocuments(): DocumentMedical[] {
  return [
    {
      id: 401,
      patientId: 10,
      patientNomComplet: demoState.patient.nomComplet,
      praticienId: 6,
      praticienNomComplet: 'Dr Jean-Luc Kouamé',
      titre: 'Compte rendu ECG & Bilan lipidique',
      categorie: 'BIOLOGIE',
      nomFichier: 'bilan_cardio_2026.pdf',
      tailleLabel: '840 Ko',
      resume: 'Rythme sinusal régulier, bilan lipidique dans les valeurs cibles.',
      dateDocument: addDaysIso(todayIso(), -45),
      fichierDisponible: false,
    },
    {
      id: 402,
      patientId: 10,
      patientNomComplet: demoState.patient.nomComplet,
      praticienId: 3,
      praticienNomComplet: 'Dr Aminata Diallo',
      titre: 'Certificat d’aptitude médicale',
      categorie: 'CERTIFICAT',
      nomFichier: 'certificat_aptitude_awa_kone.pdf',
      tailleLabel: '420 Ko',
      resume: 'Aptitude physique confirmée lors de la visite de suivi.',
      dateDocument: addDaysIso(todayIso(), -12),
      fichierDisponible: false,
    },
  ];
}

function demoPatientResponse(path: string, method = 'GET', body?: BodyInit | null): unknown | undefined {
  const catalog = buildDemoDiscoveryCatalog();

  if (path === '/api/public/discovery') {
    return catalog;
  }

  if (path.startsWith('/api/public/praticiens/')) {
    const id = Number(path.split('/').pop());
    return buildDemoDoctorDetail(id) ?? buildDemoDoctorDetail(3);
  }

  if (path === '/api/public/cabinets') {
    return catalog.cabinets.map((c) => ({
      id: c.id,
      slug: c.slug,
      nom: c.nom,
      slogan: c.slogan,
      adresse: c.adresse,
      commune: c.commune,
      telephone: c.telephone,
      email: c.email,
      horaires: c.horaires,
      logoUrl: c.logoUrl,
      nombrePraticiens: c.nombrePraticiens,
    }));
  }

  const cabinetCreneauxMatch = path.match(/^\/api\/public\/cabinets\/([^/?]+)\/creneaux(\?.*)?$/);
  if (cabinetCreneauxMatch) {
    const slug = cabinetCreneauxMatch[1];
    const urlQuery = new URLSearchParams(cabinetCreneauxMatch[2] || '');
    const pratIdParam = urlQuery.get('praticienId');
    const docs = catalog.praticiens.filter(
      (p) => p.cabinetSlug === slug && (!pratIdParam || p.id === Number(pratIdParam))
    );
    return docs.flatMap((d) => buildDemoSlotsForDoctor(d.id, d.nomComplet));
  }

  const cabinetPortalMatch = path.match(/^\/api\/public\/cabinets\/([^/?]+)$/);
  if (cabinetPortalMatch) {
    const slug = cabinetPortalMatch[1];
    const cab = catalog.cabinets.find((c) => c.slug === slug) || catalog.cabinets[0];
    const prats = catalog.praticiens.filter((p) => p.cabinetSlug === cab.slug);
    const baseFee = prats[0]?.tarifConsultationFcfa || 15000;
    return {
      cabinet: {
        id: cab.id,
        slug: cab.slug,
        nom: cab.nom,
        slogan: cab.slogan,
        adresse: cab.adresse,
        commune: cab.commune,
        telephone: cab.telephone,
        email: cab.email,
        horaires: cab.horaires,
        logoUrl: cab.logoUrl,
        nombrePraticiens: prats.length,
      },
      praticiens: prats.map((p) => ({
        id: p.id,
        nom: p.nom,
        prenom: p.prenom,
        nomComplet: p.nomComplet,
        specialite: p.specialite,
        bio: p.bio,
        numeroOrdre: p.numeroOrdre,
        tarifConsultationFcfa: p.tarifConsultationFcfa,
        couleurAgenda: p.couleurAgenda,
      })),
      motifs: [
        { id: 1, libelle: `Consultation ${prats[0]?.specialite.toLowerCase() || 'générale'}`, dureeMinutes: 30, tarifFcfa: baseFee },
        { id: 2, libelle: 'Consultation de suivi', dureeMinutes: 25, tarifFcfa: Math.max(10000, baseFee - 3000) },
        { id: 3, libelle: 'Bilan de prévention', dureeMinutes: 40, tarifFcfa: baseFee + 5000 },
      ],
      tarifs: [
        { id: 1, code: 'CONSULT', libelle: 'Consultation standard', tarifFcfa: baseFee },
        { id: 2, code: 'SUIVI', libelle: 'Suivi thérapeutique', tarifFcfa: Math.max(10000, baseFee - 3000) },
      ],
    };
  }

  if (path === '/api/patient/mon-espace') {
    const payload: PatientAdminDetail = {
      patient: { ...demoState.patient, rappelSmsActif: demoState.rappelSmsActif },
      rendezVous: demoState.rendezVous,
      accesDossier: [
        {
          id: 1,
          patientId: 10,
          utilisateurNom: 'Dr Aminata Diallo',
          utilisateurRoles: 'PRATICIEN',
          action: 'CONSULTATION_DOSSIER',
          details: 'Mise à jour du suivi et émission d’ordonnance',
          dateAcces: new Date(Date.now() - 86400000 * 12).toISOString(),
        },
        {
          id: 2,
          patientId: 10,
          utilisateurNom: 'Dr Jean-Luc Kouamé',
          utilisateurRoles: 'PRATICIEN',
          action: 'CONSULTATION_DOSSIER',
          details: 'Ajout du compte rendu ECG',
          dateAcces: new Date(Date.now() - 86400000 * 45).toISOString(),
        },
      ],
    };
    return payload;
  }

  if (path === '/api/patient/dossier-medical') {
    const dossier: DossierMedicalDetail = {
      id: 10,
      patient: { ...demoState.patient, rappelSmsActif: demoState.rappelSmsActif },
      groupeSanguin: 'O+',
      antecedents: 'Aucun antécédent chirurgical majeur. Suivi préventif annuel.',
      allergies: 'Pénicilline (réaction cutanée légère)',
      notesGenerales: 'Suivi régulier au Cabinet Médical Horizon.',
      consultations: [
        {
          id: 301,
          dossierMedicalId: 10,
          patientId: 10,
          patientNomComplet: demoState.patient.nomComplet,
          praticienId: 3,
          praticienNomComplet: 'Dr Aminata Diallo',
          praticienSpecialite: 'Médecine générale',
          rendezVousId: 502,
          dateConsultation: new Date(Date.now() - 86400000 * 12).toISOString(),
          typeConsultation: 'Suivi médical',
          tensionArterielle: '118/76',
          poulsBpm: 72,
          temperatureC: '36.8',
          poidsKg: '62',
          motif: 'Suivi médical & tension',
          observations: 'État général satisfaisant, constantes normales.',
          examenClinique: 'Auscultation cardio-pulmonaire normale.',
          diagnostic: 'Bilan de santé normal',
          conduiteATenir: 'Poursuite de l’hydratation et contrôle dans 6 mois.',
          actesRealises: 'Consultation + prise de constantes',
          notesComplementaires: null,
        },
        {
          id: 302,
          dossierMedicalId: 10,
          patientId: 10,
          patientNomComplet: demoState.patient.nomComplet,
          praticienId: 6,
          praticienNomComplet: 'Dr Jean-Luc Kouamé',
          praticienSpecialite: 'Cardiologie',
          rendezVousId: 503,
          dateConsultation: new Date(Date.now() - 86400000 * 45).toISOString(),
          typeConsultation: 'Bilan cardiovasculaire',
          tensionArterielle: '120/78',
          poulsBpm: 70,
          temperatureC: '36.7',
          poidsKg: '62',
          motif: 'Bilan cardiovasculaire & ECG',
          observations: 'Aucune anomalie rythmique.',
          examenClinique: 'ECG 12 dérivations normal.',
          diagnostic: 'Bilan cardiovasculaire rassurant',
          conduiteATenir: 'Activité physique régulière 30 min/jour.',
          actesRealises: 'ECG + consultation spécialisée',
          notesComplementaires: null,
        },
      ],
      ordonnances: getDemoOrdonnances(),
      documents: getDemoDocuments(),
      accesAudit: [
        {
          id: 1,
          patientId: 10,
          utilisateurNom: 'Dr Aminata Diallo',
          utilisateurRoles: 'PRATICIEN',
          action: 'CONSULTATION_DOSSIER',
          details: 'Consultation du dossier médical',
          dateAcces: new Date(Date.now() - 86400000 * 12).toISOString(),
        },
      ],
    };
    return dossier;
  }

  if (path === '/api/patient/ordonnances') return getDemoOrdonnances();
  if (path === '/api/patient/documents') return getDemoDocuments();

  if (path === '/api/patient/rappel-sms' && method === 'PATCH') {
    if (typeof body === 'string') {
      try {
        const parsed = JSON.parse(body);
        demoState.rappelSmsActif = Boolean(parsed.rappelSmsActif);
        demoState.patient.rappelSmsActif = demoState.rappelSmsActif;
      } catch {
        // ignore
      }
    }
    return { ...demoState.patient };
  }

  if (path === '/api/patient/profil' && method === 'PATCH') {
    if (typeof body === 'string') {
      try {
        const patch = JSON.parse(body);
        demoState.patient = {
          ...demoState.patient,
          ...patch,
        };
      } catch {
        // ignore
      }
    }
    return { ...demoState.patient };
  }

  const cancelMatch = path.match(/^\/api\/agenda\/rendez-vous\/(\d+)\/annuler$/);
  if (cancelMatch && method === 'POST') {
    const rdvId = Number(cancelMatch[1]);
    demoState.rendezVous = demoState.rendezVous.map((r) =>
      r.id === rdvId ? { ...r, statut: 'ANNULE' } : r
    );
    return demoState.rendezVous.find((r) => r.id === rdvId);
  }

  const bookMatch = path.match(/^\/api\/public\/cabinets\/([^/?]+)\/rendez-vous$/);
  if (bookMatch && method === 'POST') {
    const slug = bookMatch[1];
    const cab = catalog.cabinets.find((c) => c.slug === slug) || catalog.cabinets[0];
    let req: { creneauId?: number; motifId?: number; motifLibelle?: string; notes?: string } = {};
    if (typeof body === 'string') {
      try {
        req = JSON.parse(body);
      } catch {
        // ignore
      }
    }
    const allCabSlots = catalog.praticiens
      .filter((p) => p.cabinetSlug === cab.slug)
      .flatMap((p) => buildDemoSlotsForDoctor(p.id, p.nomComplet));
    const matchedSlot = allCabSlots.find((s) => s.id === req.creneauId) || allCabSlots[0];
    const doc = catalog.praticiens.find((p) => p.id === matchedSlot?.praticienId) || catalog.praticiens[0];
    const newId = 600 + demoState.rendezVous.length;
    const newRdv: RendezVous = {
      id: newId,
      patientId: 10,
      patientNomComplet: demoState.patient.nomComplet,
      patientTelephone: demoState.patient.telephone,
      praticienId: doc.id,
      praticienNomComplet: doc.nomComplet,
      praticienSpecialite: doc.specialite,
      praticienCouleur: doc.couleurAgenda,
      creneauId: matchedSlot?.id || 7999,
      motifId: req.motifId ?? 1,
      motifLibelle: req.motifLibelle || 'Consultation médicale',
      dateRdv: matchedSlot?.dateCreneau || addDaysIso(todayIso(), 1),
      heureDebut: matchedSlot?.heureDebut || '09:30',
      heureFin: matchedSlot?.heureFin || '10:00',
      statut: 'PLANIFIE',
      source: 'EN_LIGNE',
      notes: req.notes || null,
      rappelEnvoye: false,
      factureId: null,
      factureStatut: null,
      arriveA: null,
      termineA: null,
    };
    demoState.rendezVous = [newRdv, ...demoState.rendezVous];
    return {
      rendezVousId: newId,
      reference: `RDV-${newId}`,
      cabinetNom: cab.nom,
      cabinetAdresse: `${cab.adresse}, ${cab.commune}`,
      cabinetTelephone: cab.telephone,
      praticienNom: doc.nomComplet,
      praticienSpecialite: doc.specialite,
      dateRdv: newRdv.dateRdv,
      heureDebut: newRdv.heureDebut,
      heureFin: newRdv.heureFin,
      motifLibelle: newRdv.motifLibelle,
      patientNomComplet: demoState.patient.nomComplet,
      patientTelephone: demoState.patient.telephone,
      smsStatut: 'ENVOYE',
      smsMessageInfo: 'SMS de confirmation envoyé.',
      createdAt: new Date().toISOString(),
    };
  }

  return undefined;
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, code: string, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearSession();
          return null;
        }
        const data: AuthResponse = await res.json();
        setSession(data);
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const { accessToken } = useAuthStore.getState();
  if (DEMO_MODE_ENABLED && accessToken === DEMO_PATIENT_ACCESS_TOKEN) {
    const method = (options.method || 'GET').toUpperCase();
    const isDemoMutation = path === '/api/patient/rappel-sms'
      || path === '/api/patient/profil'
      || path.endsWith('/annuler')
      || path.endsWith('/rendez-vous');
    const demoResult = demoPatientResponse(path, method, options.body);
    if (demoResult !== undefined || isDemoMutation) {
      return demoResult as T;
    }
  }
  const network = useNetworkStore.getState();
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const startedAt = performance.now();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const elapsed = performance.now() - startedAt;
    if (navigator.onLine) {
      network.setStatus(elapsed > 3500 ? 'unstable' : 'online');
    }
  } catch {
    network.setStatus(navigator.onLine ? 'unstable' : 'offline');
    throw new ApiClientError(0, 'NETWORK_ERROR', 'Connexion au serveur impossible. Vérifiez votre réseau.');
  }

  if (res.status === 401 && retryOn401 && !path.startsWith('/api/auth/')) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      return apiFetch<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let body: { code?: string; message?: string; fieldErrors?: Record<string, string> } = {};
    try {
      body = await res.json();
    } catch {
      // ignore non-json error
    }
    throw new ApiClientError(
      res.status,
      body.code || `HTTP_${res.status}`,
      body.message || 'Une erreur est survenue lors de la requête.',
      body.fieldErrors
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export async function downloadPdf(path: string, filename: string): Promise<void> {
  if (DEMO_MODE_ENABLED && useAuthStore.getState().accessToken === DEMO_PATIENT_ACCESS_TOKEN) {
    const blob = new Blob([
      'Ordonnance de demonstration\n\nPatient : Awa Koné\nMedicament : Paracetamol 1000 mg\nPosologie : 1 comprimé après les repas',
    ], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    return;
  }
  await downloadFile(path, filename);
}

export async function downloadFile(
  path: string,
  filename: string,
  extraHeaders: Record<string, string> = {}
): Promise<void> {
  const { accessToken } = useAuthStore.getState();
  const headers = new Headers(extraHeaders);
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  let res = await fetch(`${API_BASE}${path}`, { headers });
  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      res = await fetch(`${API_BASE}${path}`, { headers });
    }
  }
  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    let message = 'Impossible de télécharger le fichier demandé.';
    try {
      const body = await res.json();
      code = body.code || code;
      message = body.message || message;
    } catch {
      // non-json error body
    }
    throw new ApiClientError(res.status, code, message);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition');
  const utf8Name = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const asciiName = disposition?.match(/filename="([^"]+)"/i)?.[1];
  const resolvedName = utf8Name ? decodeURIComponent(utf8Name) : asciiName || filename;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = resolvedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
