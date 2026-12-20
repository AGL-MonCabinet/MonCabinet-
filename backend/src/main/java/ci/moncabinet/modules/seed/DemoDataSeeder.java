package ci.moncabinet.modules.seed;

import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.modules.superadmin.domain.*;
import ci.moncabinet.modules.superadmin.repository.*;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Component
@ConditionalOnProperty(name = "app.demo.seed", havingValue = "true", matchIfMissing = true)
public class DemoDataSeeder implements ApplicationRunner {

    private static final ZoneId ABIDJAN = ZoneId.of("Africa/Abidjan");

    private final CabinetRepository cabinetRepository;
    private final AbonnementRepository abonnementRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PraticienRepository praticienRepository;
    private final MotifConsultationRepository motifRepository;
    private final TarifActeRepository tarifActeRepository;
    private final PatientRepository patientRepository;
    private final DisponibiliteRepository disponibiliteRepository;
    private final CreneauRepository creneauRepository;
    private final RendezVousRepository rendezVousRepository;
    private final DossierMedicalRepository dossierMedicalRepository;
    private final ConsultationRepository consultationRepository;
    private final OrdonnanceRepository ordonnanceRepository;
    private final AccesDossierRepository accesDossierRepository;
    private final FactureRepository factureRepository;
    private final PaiementRepository paiementRepository;
    private final ClotureJourneeRepository clotureJourneeRepository;
    private final SmsLogRepository smsLogRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final CabinetDossierRepository cabinetDossierRepository;
    private final CabinetDocumentRepository cabinetDocumentRepository;
    private final CabinetDossierHistoryRepository cabinetDossierHistoryRepository;
    private final DocumentMedicalRepository documentMedicalRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final PlatformPaymentRepository platformPaymentRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(
            CabinetRepository cabinetRepository,
            AbonnementRepository abonnementRepository,
            UtilisateurRepository utilisateurRepository,
            PraticienRepository praticienRepository,
            MotifConsultationRepository motifRepository,
            TarifActeRepository tarifActeRepository,
            PatientRepository patientRepository,
            DisponibiliteRepository disponibiliteRepository,
            CreneauRepository creneauRepository,
            RendezVousRepository rendezVousRepository,
            DossierMedicalRepository dossierMedicalRepository,
            ConsultationRepository consultationRepository,
            OrdonnanceRepository ordonnanceRepository,
            AccesDossierRepository accesDossierRepository,
            FactureRepository factureRepository,
            PaiementRepository paiementRepository,
            ClotureJourneeRepository clotureJourneeRepository,
            SmsLogRepository smsLogRepository,
            SubscriptionPlanRepository subscriptionPlanRepository,
            CabinetDossierRepository cabinetDossierRepository,
            CabinetDocumentRepository cabinetDocumentRepository,
            CabinetDossierHistoryRepository cabinetDossierHistoryRepository,
            DocumentMedicalRepository documentMedicalRepository,
            SupportTicketRepository supportTicketRepository,
            PlatformPaymentRepository platformPaymentRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.cabinetRepository = cabinetRepository;
        this.abonnementRepository = abonnementRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.praticienRepository = praticienRepository;
        this.motifRepository = motifRepository;
        this.tarifActeRepository = tarifActeRepository;
        this.patientRepository = patientRepository;
        this.disponibiliteRepository = disponibiliteRepository;
        this.creneauRepository = creneauRepository;
        this.rendezVousRepository = rendezVousRepository;
        this.dossierMedicalRepository = dossierMedicalRepository;
        this.consultationRepository = consultationRepository;
        this.ordonnanceRepository = ordonnanceRepository;
        this.accesDossierRepository = accesDossierRepository;
        this.factureRepository = factureRepository;
        this.paiementRepository = paiementRepository;
        this.clotureJourneeRepository = clotureJourneeRepository;
        this.smsLogRepository = smsLogRepository;
        this.subscriptionPlanRepository = subscriptionPlanRepository;
        this.cabinetDossierRepository = cabinetDossierRepository;
        this.cabinetDocumentRepository = cabinetDocumentRepository;
        this.cabinetDossierHistoryRepository = cabinetDossierHistoryRepository;
        this.documentMedicalRepository = documentMedicalRepository;
        this.supportTicketRepository = supportTicketRepository;
        this.platformPaymentRepository = platformPaymentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (cabinetRepository.count() > 0) {
            return;
        }
        seedPlatformPlansAndSuperAdmin();
        Cabinet horizon = seedHorizonCabinet();
        Cabinet sainteMarie = seedSainteMarieCabinet();
        seedVerificationPipelineAndSupport(horizon, sainteMarie);
    }

    private Cabinet seedHorizonCabinet() {
        LocalDate today = LocalDate.now(ABIDJAN);

        Cabinet horizon = new Cabinet();
        horizon.setSlug("horizon-abidjan");
        horizon.setNom("Cabinet Médical Horizon");
        horizon.setSlogan("Votre cabinet, mieux organisé.");
        horizon.setTypeEtablissement("Clinique de proximité");
        horizon.setSpecialitePrincipale("Médecine générale & Pédiatrie");
        horizon.setAdresse("Boulevard François Mitterrand, Riviera 2");
        horizon.setCommune("Cocody, Abidjan");
        horizon.setVille("Abidjan");
        horizon.setTelephone("+225 27 22 44 80 10");
        horizon.setEmail("accueil@horizon-abidjan.ci");
        horizon.setHoraires("Lun - Sam : 07h30 - 19h00");
        horizon.setResponsableMedicoLegal("Dr Aminata Diallo (ONMCI-2016-1142)");
        horizon.setChecklistInfoOk(true);
        horizon.setChecklistHorairesOk(true);
        horizon.setChecklistEquipeOk(true);
        horizon.setChecklistTarifsOk(true);
        horizon.setActif(true);
        horizon = cabinetRepository.save(horizon);

        Abonnement abo = new Abonnement();
        abo.setCabinet(horizon);
        abo.setStatut(StatutAbonnement.ESSAI);
        abo.setTarifAnnuelFcfa(350000L);
        abo.setDateDebut(today.minusDays(6));
        abo.setDateFinEssai(today.plusDays(24));
        abo.setDateEcheance(today.plusDays(24));
        abonnementRepository.save(abo);

        String pass = passwordEncoder.encode("Horizon2026!");

        // Utilisateurs
        Utilisateur uDiallo = createUser(horizon, "Diallo", "Dr Aminata", "dr.diallo@horizon.ci", "+225 07 07 11 22 33", pass, Set.of(Role.PRATICIEN, Role.RESPONSABLE));
        Utilisateur uTraore = createUser(horizon, "Traoré", "Dr Moussa", "dr.traore@horizon.ci", "+225 07 08 22 33 44", pass, Set.of(Role.PRATICIEN));
        Utilisateur uKouassi = createUser(horizon, "Kouassi", "Dr Aya", "dr.kouassi@horizon.ci", "+225 05 04 33 44 55", pass, Set.of(Role.PRATICIEN));
        createUser(horizon, "Bamba", "Stéphane", "gerant@horizon.ci", "+225 01 02 44 55 66", pass, Set.of(Role.RESPONSABLE));
        Utilisateur uSecretaire = createUser(horizon, "Koffi", "Adjoua", "secretaire@horizon.ci", "+225 07 49 55 66 77", pass, Set.of(Role.SECRETAIRE));
        Utilisateur uCaissiere = createUser(horizon, "Coulibaly", "Mariam", "caisse@horizon.ci", "+225 05 55 66 77 88", pass, Set.of(Role.CAISSIERE));

        // Praticiens
        Praticien drDiallo = createPraticien(horizon, uDiallo, "Diallo", "Dr Aminata", "Médecine générale",
                "Médecin généraliste diplômée d'État, suivi des pathologies chroniques et médecine préventive.", "ONMCI-2016-1142", 15000L, "#087F63");
        Praticien drTraore = createPraticien(horizon, uTraore, "Traoré", "Dr Moussa", "Médecine générale",
                "12 ans d'expérience en médecine de proximité et prise en charge familiale à Abidjan.", "ONMCI-2014-0875", 15000L, "#7955D9");
        Praticien drKouassi = createPraticien(horizon, uKouassi, "Kouassi", "Dr Aya", "Pédiatrie",
                "Pédiatre dédiée au suivi du nourrisson, vaccinations et urgences pédiatriques.", "ONMCI-2019-2031", 20000L, "#E8A34A");

        // Motifs & Tarifs
        MotifConsultation mGen = createMotif(horizon, "Consultation médecine générale", 30, 15000L);
        MotifConsultation mPed = createMotif(horizon, "Consultation pédiatrique", 30, 20000L);
        MotifConsultation mSuivi = createMotif(horizon, "Suivi tension / diabète", 30, 12000L);
        MotifConsultation mVacc = createMotif(horizon, "Vaccination & carnet de santé", 30, 10000L);

        createTarif(horizon, "CONS-GEN", "Consultation médecine générale", 15000L);
        createTarif(horizon, "CONS-PED", "Consultation pédiatrique", 20000L);
        createTarif(horizon, "TDR-PALU", "Test rapide paludisme (TDR)", 5000L);
        createTarif(horizon, "GLYC", "Mesure glycémie capillaire", 3000L);
        createTarif(horizon, "PANSEMENT", "Soin infirmier / pansement simple", 4500L);
        createTarif(horizon, "CERTIF", "Certificat médical d'aptitude", 10000L);

        // Patients fictifs (données de démonstration)
        List<Patient> patients = List.of(
                createPatient(horizon, "Koné", "Awa", "+225 07 48 12 34 56", "awa.kone@exemple.ci", LocalDate.of(1992, 4, 14), Sexe.F, "Cocody Angré", "MUGEF-CI", "MG-88412", today.minusDays(4)),
                createPatient(horizon, "Yao", "Kouadio", "+225 05 44 21 98 10", "kouadio.yao@exemple.ci", LocalDate.of(1985, 9, 2), Sexe.M, "Riviera Palmeraie", "NSIA Santé", "NS-44901", today.minusDays(2)),
                createPatient(horizon, "Ouattara", "Fatoumata", "+225 01 41 33 77 12", "fatou.ouattara@exemple.ci", LocalDate.of(1998, 11, 21), Sexe.F, "Cocody II Plateaux", null, null, today.minusDays(1)),
                createPatient(horizon, "N'Guessan", "Jean-Marc", "+225 07 79 10 20 30", "jm.nguessan@exemple.ci", LocalDate.of(1976, 6, 8), Sexe.M, "Marcory Résidentiel", "AXA CI", "AX-10293", today.minusDays(10)),
                createPatient(horizon, "Touré", "Mariam", "+225 05 06 88 99 00", "mariam.toure@exemple.ci", LocalDate.of(2021, 2, 19), Sexe.F, "Cocody Riviera 3", "ASCOMA", "AS-77120", today.minusDays(3)),
                createPatient(horizon, "Gnahoré", "Serge", "+225 07 58 14 25 36", "serge.gnahore@exemple.ci", LocalDate.of(1989, 12, 3), Sexe.M, "Bingerville", null, null, today.minusDays(7)),
                createPatient(horizon, "Bédié", "Clarisse", "+225 01 51 62 73 84", "clarisse.bedie@exemple.ci", LocalDate.of(1968, 3, 27), Sexe.F, "Cocody Danga", "MUGEF-CI", "MG-55209", today),
                createPatient(horizon, "Soro", "Ibrahim", "+225 07 67 89 01 23", "ibrahim.soro@exemple.ci", LocalDate.of(2019, 8, 15), Sexe.M, "Abobo Dokui", null, null, today.minusDays(5))
        );

        // Dossiers médicaux + consultations de démonstration
        List<DossierMedical> dossiers = new ArrayList<>();
        for (Patient p : patients) {
            DossierMedical dm = new DossierMedical();
            dm.setCabinet(horizon);
            dm.setPatient(p);
            dm.setGroupeSanguin(p.getSexe() == Sexe.F ? "O+" : "A+");
            dm.setAntecedents("[DÉMONSTRATION] Aucun antécédent chirurgical majeur.");
            dm.setAllergies(p.getNom().equals("Koné") ? "[DÉMONSTRATION] Pénicilline (éruption cutanée)" : "Aucune allergie connue");
            dm.setNotesGenerales("Dossier fictif de démonstration MonCabinet.");
            dossiers.add(dossierMedicalRepository.save(dm));
        }

        // Disponibilités & Créneaux pour aujourd'hui et les 7 prochains jours
        List<Creneau> todayDialloSlots = createDaySlots(horizon, drDiallo, today, LocalTime.of(8, 0), LocalTime.of(13, 0), 2);
        List<Creneau> todayTraoreSlots = createDaySlots(horizon, drTraore, today, LocalTime.of(8, 30), LocalTime.of(12, 30), 2);
        List<Creneau> todayKouassiSlots = createDaySlots(horizon, drKouassi, today, LocalTime.of(9, 0), LocalTime.of(12, 30), 1);

        for (int offset = 1; offset <= 7; offset++) {
            LocalDate d = today.plusDays(offset);
            createDaySlots(horizon, drDiallo, d, LocalTime.of(8, 0), LocalTime.of(12, 30), 2);
            createDaySlots(horizon, drTraore, d, LocalTime.of(9, 0), LocalTime.of(13, 0), 2);
            createDaySlots(horizon, drKouassi, d, LocalTime.of(9, 30), LocalTime.of(12, 30), 1);
        }

        // Créneaux passés pour alimenter l'historique & statistiques des 14 derniers jours
        List<Praticien> prats = List.of(drDiallo, drTraore, drKouassi);
        for (int dOffset = 14; dOffset >= 1; dOffset--) {
            LocalDate pastDate = today.minusDays(dOffset);
            Praticien prat = prats.get(dOffset % 3);
            List<Creneau> pastSlots = createDaySlots(horizon, prat, pastDate, LocalTime.of(8, 30), LocalTime.of(11, 30), 2);
            for (int i = 0; i < Math.min(4, pastSlots.size()); i++) {
                Patient pat = patients.get((dOffset + i) % patients.size());
                Creneau slot = pastSlots.get(i);
                StatutRendezVous st = (i == 3 && dOffset % 3 == 0) ? StatutRendezVous.ANNULE : StatutRendezVous.TERMINE;
                RendezVous rdv = createRdv(horizon, pat, prat, slot, prat.equals(drKouassi) ? mPed : mGen, st,
                        i % 2 == 0 ? SourceReservation.EN_LIGNE : SourceReservation.SECRETARIAT, "[DÉMO] Rendez-vous historique");

                if (st == StatutRendezVous.TERMINE) {
                    Facture fac = createFactureAndPayment(
                            horizon, pat, rdv, pastDate, prat.getTarifConsultationFcfa(),
                            dOffset <= 2 && i == 1 ? 0L : prat.getTarifConsultationFcfa(),
                            ModePaiement.values()[(dOffset + i) % ModePaiement.values().length],
                            uCaissiere
                    );
                    if (fac.getStatut() == StatutFacture.PAYEE && dOffset >= 2) {
                        // Clôtures historiques (on laisse aujourd'hui ouvert !)
                    }
                }
            }
            if (dOffset >= 2) {
                createHistoricalClosure(horizon, pastDate, uCaissiere);
            }
        }

        // Rendez-vous d'aujourd'hui (tous les statuts représentés pour un planning vivant)
        RendezVous r1 = createRdv(horizon, patients.get(0), drDiallo, todayDialloSlots.get(0), mGen, StatutRendezVous.TERMINE, SourceReservation.EN_LIGNE, "Contrôle fièvre & céphalées");
        RendezVous r2 = createRdv(horizon, patients.get(1), drDiallo, todayDialloSlots.get(1), mSuivi, StatutRendezVous.EN_CONSULTATION, SourceReservation.SECRETARIAT, "Bilan tension artérielle");
        RendezVous r3 = createRdv(horizon, patients.get(2), drDiallo, todayDialloSlots.get(2), mGen, StatutRendezVous.ARRIVE, SourceReservation.EN_LIGNE, "Patient en salle d'attente");
        RendezVous r4 = createRdv(horizon, patients.get(3), drDiallo, todayDialloSlots.get(3), mGen, StatutRendezVous.PLANIFIE, SourceReservation.EN_LIGNE, null);
        createRdv(horizon, patients.get(5), drTraore, todayTraoreSlots.get(0), mGen, StatutRendezVous.ARRIVE, SourceReservation.SECRETARIAT, null);
        createRdv(horizon, patients.get(6), drTraore, todayTraoreSlots.get(1), mSuivi, StatutRendezVous.EN_RETARD, SourceReservation.EN_LIGNE, "Retard signalé par téléphone");
        // Remplir complètement le premier créneau de Dr Kouassi (quota=1) pour illustrer RG2 (COMPLET)
        createRdv(horizon, patients.get(4), drKouassi, todayKouassiSlots.get(0), mPed, StatutRendezVous.PLANIFIE, SourceReservation.EN_LIGNE, "Visite pédiatrique 4 ans");
        todayKouassiSlots.get(0).setStatut(StatutCreneau.COMPLET);
        creneauRepository.save(todayKouassiSlots.get(0));
        createRdv(horizon, patients.get(7), drKouassi, todayKouassiSlots.get(1), mVacc, StatutRendezVous.PLANIFIE, SourceReservation.SECRETARIAT, "Rappel vaccin");

        // Factures d'aujourd'hui (payées et en attente)
        createFactureAndPayment(horizon, patients.get(0), r1, today, 20000L, 20000L, ModePaiement.ORANGE_MONEY, uCaissiere);
        createFactureAndPayment(horizon, patients.get(1), r2, today, 12000L, 12000L, ModePaiement.WAVE, uCaissiere);
        createFactureAndPayment(horizon, patients.get(2), r3, today, 15000L, 0L, ModePaiement.ESPECES, uCaissiere);

        // Consultation & Ordonnance de démonstration pour Awa Koné
        Consultation c1 = new Consultation();
        c1.setCabinet(horizon);
        c1.setDossierMedical(dossiers.get(0));
        c1.setPraticien(drDiallo);
        c1.setRendezVous(r1);
        c1.setDateConsultation(Instant.now().minus(2, ChronoUnit.HOURS));
        c1.setTypeConsultation("Consultation de suivi");
        c1.setTensionArterielle("120/80");
        c1.setPoulsBpm(74);
        c1.setTemperatureC("38,2");
        c1.setPoidsKg("64");
        c1.setMotif("Fièvre modérée et fatigue depuis 48h");
        c1.setObservations("[DONNÉES DE DÉMONSTRATION] TA 120/80 mmHg, T° 38.2°C, auscultation cardio-pulmonaire normale.");
        c1.setExamenClinique("Auscultation cardio-pulmonaire normale, bruits du cœur réguliers sans souffle. Abdomen souple.");
        c1.setDiagnostic("[DONNÉES DE DÉMONSTRATION] Syndrome grippal simple — TDR paludisme négatif.");
        c1.setConduiteATenir("Traitement symptomatique 5 jours, hydratation abondante et contrôle à 72h si fièvre persistante.");
        c1.setActesRealises("Consultation médecine générale, Test rapide paludisme (TDR)");
        c1.setNotesComplementaires("Hydratation abondante et repos 48h.");
        c1 = consultationRepository.save(c1);

        // Documents médicaux de démonstration
        createDocMedical(horizon, patients.get(0), drDiallo, "Bilan biologique & NFS — Awa Koné", CategorieDocumentMedical.BIOLOGIE, "bilan_nfs_awa_kone.pdf", "1,2 Mo", "Hémogramme et glycémie à jeun conformes.", today.minusDays(4));
        createDocMedical(horizon, patients.get(1), drTraore, "Test rapide paludisme & CRP — Kouadio Yao", CategorieDocumentMedical.BIOLOGIE, "tdr_crp_kouadio.pdf", "840 Ko", "TDR négatif, CRP légèrement élevée.", today);
        createDocMedical(horizon, patients.get(2), drDiallo, "Échographie obstétricale T2 — Fatoumata Ouattara", CategorieDocumentMedical.IMAGERIE, "echo_t2_ouattara.pdf", "3,4 Mo", "Croissance fœtale harmonieuse.", today.minusDays(6));
        createDocMedical(horizon, patients.get(3), drDiallo, "Certificat d'aptitude sportive — Jean-Marc N'Guessan", CategorieDocumentMedical.CERTIFICAT, "certificat_aptitude_jm.pdf", "420 Ko", "Apte à la pratique sportive.", today.minusDays(2));

        Ordonnance ord = new Ordonnance();
        ord.setCabinet(horizon);
        ord.setDossierMedical(dossiers.get(0));
        ord.setConsultation(c1);
        ord.setPraticien(drDiallo);
        ord.setNumeroOrdonnance("ORD-" + today.getYear() + "-0001");
        ord.setDateOrdonnance(today);
        ord.setSignee(true);
        ord.setDateSignature(Instant.now().minus(1, ChronoUnit.HOURS));
        ord.setInstructionsGenerales("Traitement symptomatique de démonstration. Consulter si la fièvre persiste au-delà de 72h.");

        LigneOrdonnance lo1 = new LigneOrdonnance();
        lo1.setOrdonnance(ord);
        lo1.setOrdre(1);
        lo1.setMedicament("Paracétamol 1000 mg comprimés");
        lo1.setPosologie("1 comprimé matin, midi et soir");
        lo1.setDuree("5 jours");
        lo1.setInstructions("À prendre après les repas");
        ord.getLignes().add(lo1);

        LigneOrdonnance lo2 = new LigneOrdonnance();
        lo2.setOrdonnance(ord);
        lo2.setOrdre(2);
        lo2.setMedicament("Vitamine C 500 mg");
        lo2.setPosologie("1 comprimé le matin");
        lo2.setDuree("10 jours");
        lo2.setInstructions("Dissoudre dans un grand verre d'eau");
        ord.getLignes().add(lo2);
        ordonnanceRepository.save(ord);

        // Journal d'accès au dossier
        AccesDossier acc = new AccesDossier();
        acc.setCabinet(horizon);
        acc.setDossierMedical(dossiers.get(0));
        acc.setPatient(patients.get(0));
        acc.setUtilisateur(uDiallo);
        acc.setUtilisateurNom(uDiallo.getNomComplet());
        acc.setUtilisateurRoles("PRATICIEN, RESPONSABLE");
        acc.setAction(ActionAudit.AJOUT_CONSULTATION);
        acc.setDetails("Consultation et ordonnance (données de démonstration)");
        acc.setDateAcces(Instant.now().minus(1, ChronoUnit.HOURS));
        accesDossierRepository.save(acc);

        // Trace SMS honnête (non configuré par défaut)
        SmsLog sms = new SmsLog();
        sms.setCabinet(horizon);
        sms.setRendezVous(r1);
        sms.setDestinataireTelephone(patients.get(0).getTelephone());
        sms.setDestinataireNom(patients.get(0).getNomComplet());
        sms.setTypeSms(TypeSms.CONFIRMATION);
        sms.setContenu("Cabinet Médical Horizon : RDV confirmé aujourd'hui à 08:00 avec Dr Aminata Diallo.");
        sms.setStatut(StatutSms.NON_CONFIGURE);
        sms.setPasserelle("AUCUNE_PASSERELLE");
        sms.setErreurMessage("Passerelle SMS non configurée (environnement de démonstration).");
        smsLogRepository.save(sms);
        return horizon;
    }

    private Cabinet seedSainteMarieCabinet() {
        LocalDate today = LocalDate.now(ABIDJAN);

        Cabinet c2 = new Cabinet();
        c2.setSlug("sainte-marie-marcory");
        c2.setNom("Clinique Sainte-Marie Marcory");
        c2.setSlogan("Soins de proximité à Marcory Zone 4.");
        c2.setTypeEtablissement("Clinique de proximité");
        c2.setSpecialitePrincipale("Médecine générale");
        c2.setAdresse("Rue Pierre et Marie Curie, Zone 4");
        c2.setCommune("Marcory, Abidjan");
        c2.setVille("Abidjan");
        c2.setTelephone("+225 27 21 35 12 90");
        c2.setEmail("contact@saintemarie.ci");
        c2.setHoraires("Lun - Sam : 08h00 - 18h30");
        c2.setResponsableMedicoLegal("Dr Jean-Luc Kouamé (ONMCI-2015-0912)");
        c2.setActif(true);
        c2 = cabinetRepository.save(c2);

        Abonnement abo = new Abonnement();
        abo.setCabinet(c2);
        abo.setStatut(StatutAbonnement.ACTIF);
        abo.setTarifAnnuelFcfa(350000L);
        abo.setDateDebut(today.minusMonths(2));
        abo.setDateFinEssai(today.minusMonths(1));
        abo.setDateEcheance(today.plusMonths(10));
        abonnementRepository.save(abo);

        String pass = passwordEncoder.encode("SainteMarie2026!");
        Utilisateur uKouame = createUser(c2, "Kouamé", "Dr Jean-Luc", "gerant@saintemarie.ci", "+225 07 00 99 88 77", pass, Set.of(Role.RESPONSABLE, Role.PRATICIEN));
        Praticien drKouame = createPraticien(c2, uKouame, "Kouamé", "Dr Jean-Luc", "Médecine générale",
                "Médecin chef de la Clinique Sainte-Marie Marcory.", "ONMCI-2015-0912", 18000L, "#0B9B76");

        createMotif(c2, "Consultation générale", 30, 18000L);
        Patient p2 = createPatient(c2, "Aka", "Désiré", "+225 07 11 22 33 44", "desire.aka@exemple.ci", LocalDate.of(1990, 5, 5), Sexe.M, "Marcory", null, null, today);
        DossierMedical dm2 = new DossierMedical();
        dm2.setCabinet(c2);
        dm2.setPatient(p2);
        dm2.setAntecedents("[DÉMO CABINET 2] Données strictement isolées du Cabinet Horizon.");
        dossierMedicalRepository.save(dm2);

        createDaySlots(c2, drKouame, today.plusDays(1), LocalTime.of(9, 0), LocalTime.of(12, 0), 2);
        return c2;
    }

    private void seedPlatformPlansAndSuperAdmin() {
        createPlan("SOLO", "Formule Solo", 25000L, 250000L, 1, "1 praticien • Agenda, dossiers & ordonnances", "Indépendant");
        createPlan("ESSENTIEL", "Cabinet Essentiel", 30000L, 350000L, 5, "Jusqu'à 5 praticiens • Facturation & SMS", "Populaire");
        createPlan("CLINIQUE_PRO", "Clinique Pro", 95000L, 950000L, 25, "Praticiens illimités • Multi-services & stats", "Clinique");

        Utilisateur sa = new Utilisateur();
        sa.setCabinet(null);
        sa.setNom("Kouakou");
        sa.setPrenom("Admin Plateforme");
        sa.setEmail("superadmin@moncabinet.ci");
        sa.setTelephone("+225 27 22 00 00 01");
        sa.setPasswordHash(passwordEncoder.encode("SuperAdmin2026!"));
        sa.setRoles(Set.of(Role.SUPER_ADMIN));
        sa.setActif(true);
        utilisateurRepository.save(sa);
    }

    private void seedVerificationPipelineAndSupport(Cabinet horizon, Cabinet sainteMarie) {
        // Dossiers approuvés pour les 2 cabinets actifs
        createDossier(horizon, "MC-CI-2026-0101", StatutDossierCabinet.APPROUVE, TypePromoteur.MORALE,
                "HORIZON SANTE SARL", "CI-ABJ-03-2020-B12-01122", "Dr Aminata Diallo", "Validé lors du déploiement initial", StatutDocumentDossier.VALIDE);
        createDossier(sainteMarie, "MC-CI-2026-0215", StatutDossierCabinet.APPROUVE, TypePromoteur.MORALE,
                "SAINTE-MARIE SANTE SA", "CI-ABJ-03-2019-B14-08810", "Dr Jean-Luc Kouamé", "Conformité vérifiée", StatutDocumentDossier.VALIDE);

        // Cabinet en attente de complément (MC-CI-2026-0418 pour SuiviDossier)
        Cabinet cCompl = createPendingCabinet("clinique-sainte-marie-riviera", "Clinique Médicale Sainte-Marie",
                "Clinique de proximité", "Médecine générale & Pédiatrie", "Rue des Jardins, Riviera 2", "Cocody", "Abidjan",
                "+225 27 22 44 10 20", "direction@sainte-marie-riviera.ci", "Dr Ibrahima Koné (ONMCI-4182)");
        createDossier(cCompl, "MC-CI-2026-0418", StatutDossierCabinet.COMPLEMENT_DEMANDE, TypePromoteur.MORALE,
                "SAINTE-MARIE SANTE SARL", "CI-ABJ-03-2021-B12-04821", "Dr Ibrahima Koné",
                "Le scan de l'attestation d'inscription à l'Ordre des Médecins est partiellement illisible. Merci de déposer un document net au format PDF.",
                StatutDocumentDossier.A_REMPLACER);

        // Polyclinique Les Oliviers (En vérification)
        Cabinet cVerif = createPendingCabinet("polyclinique-les-oliviers", "Polyclinique Les Oliviers",
                "Polyclinique", "Cardiologie & Médecine générale", "Riviera 2", "Cocody", "Abidjan",
                "+225 07 08 11 22 33", "contact@oliviers.ci", "Dr Yao Kouakou (ONMCI-3412)");
        createDossier(cVerif, "MC-CI-2026-0419", StatutDossierCabinet.EN_VERIFICATION, TypePromoteur.MORALE,
                "LES OLIVIERS SANTE SAS", "CI-ABJ-2024-B-14209", "Dr Yao Kouakou", null, StatutDocumentDossier.DEPOSE);

        // Cabinet Médical Les Rosiers (Documents manquants)
        Cabinet cManq = createPendingCabinet("cabinet-les-rosiers", "Cabinet Médical Les Rosiers",
                "Cabinet médical", "Gynécologie & Pédiatrie", "Boulevard de Marseille, Zone 4", "Marcory", "Abidjan",
                "+225 27 21 35 88 10", "contact@lesrosiers.ci", "Dr Marc Kouassi (ONMCI-2901)");
        createDossier(cManq, "MC-CI-2026-0417", StatutDossierCabinet.DOCUMENTS_MANQUANTS, TypePromoteur.PHYSIQUE,
                null, null, "Dr Marc Kouassi", "Merci de joindre la copie de l'arrêté d'ouverture MSHPCMU.", StatutDocumentDossier.A_REMPLACER);

        // Paiements plateforme
        createPlatformPayment("PAY-2026-901", horizon, "Cabinet Essentiel", "Wave", 360000L, StatutPlatformPayment.VALIDE);
        createPlatformPayment("PAY-2026-902", sainteMarie, "Cabinet Essentiel", "Orange Money", 360000L, StatutPlatformPayment.VALIDE);
        createPlatformPayment("PAY-2026-903", cVerif, "Clinique Pro", "MTN MoMo", 95000L, StatutPlatformPayment.EN_ATTENTE);

        // Tickets support
        createTicket("SUP-304", horizon, "Activation rappels SMS — Cabinet Médical Horizon",
                "Souhait d'activer l'identifiant expéditeur personnalisé MonCabinet sur la passerelle Orange CI.",
                PrioriteTicket.NORMALE, StatutTicket.OUVERT, "gerant@horizon.ci");
        createTicket("SUP-303", sainteMarie, "Vérification rapprochement Wave — Clinique Sainte-Marie",
                "Demande de confirmation de référence de transaction pour le renouvellement annuel.",
                PrioriteTicket.HAUTE, StatutTicket.EN_COURS, "gerant@saintemarie.ci");
    }

    private void createPlan(String code, String nom, Long mensuel, Long annuel, int maxPrat, String desc, String badge) {
        SubscriptionPlan p = new SubscriptionPlan();
        p.setCode(code);
        p.setNom(nom);
        p.setTarifMensuelFcfa(mensuel);
        p.setTarifAnnuelFcfa(annuel);
        p.setMaxPraticiens(maxPrat);
        p.setDescription(desc);
        p.setBadgeLabel(badge);
        p.setActif(true);
        subscriptionPlanRepository.save(p);
    }

    private Cabinet createPendingCabinet(String slug, String nom, String type, String spec, String addr, String commune, String ville, String tel, String email, String medLegal) {
        LocalDate today = LocalDate.now(ABIDJAN);
        Cabinet c = new Cabinet();
        c.setSlug(slug);
        c.setNom(nom);
        c.setSlogan("Soins de qualité et organisation moderne.");
        c.setTypeEtablissement(type);
        c.setSpecialitePrincipale(spec);
        c.setAdresse(addr);
        c.setCommune(commune);
        c.setVille(ville);
        c.setTelephone(tel);
        c.setEmail(email);
        c.setHoraires("Lun - Sam • 07:30 - 19:00");
        c.setResponsableMedicoLegal(medLegal);
        c.setActif(false);
        c = cabinetRepository.save(c);

        Abonnement abo = new Abonnement();
        abo.setCabinet(c);
        abo.setStatut(StatutAbonnement.ESSAI);
        abo.setPlanCode("ESSENTIEL");
        abo.setPlanNom("Cabinet Essentiel");
        abo.setTarifAnnuelFcfa(350000L);
        abo.setDateDebut(today);
        abo.setDateFinEssai(today.plusDays(30));
        abo.setDateEcheance(today.plusDays(30));
        abonnementRepository.save(abo);
        return c;
    }

    private void createDossier(Cabinet cab, String num, StatutDossierCabinet statut, TypePromoteur type,
                               String raison, String rccm, String promoteur, String motifDecision, StatutDocumentDossier lastDocStatut) {
        CabinetDossier d = new CabinetDossier();
        d.setCabinet(cab);
        d.setNumeroDossier(num);
        d.setStatut(statut);
        d.setTypePromoteur(type);
        d.setRaisonSociale(raison);
        d.setFormeJuridique(type == TypePromoteur.MORALE ? "SARL" : null);
        d.setNumeroRccm(rccm);
        d.setNumeroDfe(type == TypePromoteur.MORALE ? "2148902-K" : null);
        d.setRepresentantLegal(promoteur);
        d.setPromoteurNom(promoteur);
        d.setPromoteurTelephone(cab.getTelephone());
        d.setPromoteurEmail(cab.getEmail());
        d.setPromoteurCni("CI-004829104");
        d.setMotifDecision(motifDecision);
        d.setDateSoumission(Instant.now().minus(1, ChronoUnit.DAYS));
        if (statut == StatutDossierCabinet.APPROUVE) {
            d.setVerifiePar("Admin Plateforme");
            d.setDateDecision(Instant.now().minus(12, ChronoUnit.HOURS));
        }
        d = cabinetDossierRepository.save(d);

        CabinetDocument doc1 = new CabinetDocument();
        doc1.setDossier(d);
        doc1.setCodeType("ARRETE_OUVERTURE");
        doc1.setLibelle("Arrêté ministériel d'ouverture");
        doc1.setNomFichier("arrete_ouverture_" + cab.getSlug() + ".pdf");
        doc1.setTailleLabel("1,4 Mo");
        doc1.setStatut(statut == StatutDossierCabinet.APPROUVE ? StatutDocumentDossier.VALIDE : StatutDocumentDossier.VALIDE);
        cabinetDocumentRepository.save(doc1);

        CabinetDocument doc2 = new CabinetDocument();
        doc2.setDossier(d);
        doc2.setCodeType("RCCM_DFE");
        doc2.setLibelle(type == TypePromoteur.MORALE ? "RCCM & DFE" : "Pièce d'identité CNI");
        doc2.setNomFichier("justificatif_juridique.pdf");
        doc2.setTailleLabel("890 Ko");
        doc2.setStatut(StatutDocumentDossier.VALIDE);
        cabinetDocumentRepository.save(doc2);

        CabinetDocument doc3 = new CabinetDocument();
        doc3.setDossier(d);
        doc3.setCodeType("ORDRE_CNI");
        doc3.setLibelle("Attestation Ordre des Médecins");
        doc3.setNomFichier("attestation_ordre.pdf");
        doc3.setTailleLabel("620 Ko");
        doc3.setStatut(lastDocStatut);
        doc3.setCommentaire(motifDecision);
        cabinetDocumentRepository.save(doc3);

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(d);
        h.setEvenement("Dossier soumis");
        h.setAuteur(promoteur);
        h.setDetails("3 documents déposés");
        h.setDateEvenement(Instant.now().minus(1, ChronoUnit.DAYS));
        cabinetDossierHistoryRepository.save(h);
    }

    private void createDocMedical(Cabinet cab, Patient pat, Praticien prat, String titre, CategorieDocumentMedical cat, String file, String size, String resume, LocalDate date) {
        DocumentMedical doc = new DocumentMedical();
        doc.setCabinet(cab);
        doc.setPatient(pat);
        doc.setPraticien(prat);
        doc.setTitre(titre);
        doc.setCategorie(cat);
        doc.setNomFichier(file);
        doc.setTailleLabel(size);
        doc.setResume(resume);
        doc.setDateDocument(date);
        documentMedicalRepository.save(doc);
    }

    private void createPlatformPayment(String ref, Cabinet cab, String planNom, String moyen, Long montant, StatutPlatformPayment statut) {
        PlatformPayment pp = new PlatformPayment();
        pp.setReference(ref);
        pp.setCabinet(cab);
        pp.setEtablissementNom(cab.getNom());
        pp.setPlanNom(planNom);
        pp.setMoyenPaiement(moyen);
        pp.setMontantFcfa(montant);
        pp.setStatut(statut);
        pp.setDateTransaction(Instant.now().minus(2, ChronoUnit.DAYS));
        platformPaymentRepository.save(pp);
    }

    private void createTicket(String ref, Cabinet cab, String sujet, String msg, PrioriteTicket prio, StatutTicket st, String email) {
        SupportTicket t = new SupportTicket();
        t.setReference(ref);
        t.setCabinet(cab);
        t.setEtablissementNom(cab.getNom());
        t.setSujet(sujet);
        t.setMessage(msg);
        t.setPriorite(prio);
        t.setStatut(st);
        t.setDemandeurEmail(email);
        supportTicketRepository.save(t);
    }

    private Utilisateur createUser(Cabinet cab, String nom, String prenom, String email, String tel, String hash, Set<Role> roles) {
        Utilisateur u = new Utilisateur();
        u.setCabinet(cab);
        u.setNom(nom);
        u.setPrenom(prenom);
        u.setEmail(email);
        u.setTelephone(tel);
        u.setPasswordHash(hash);
        u.setRoles(roles);
        u.setActif(true);
        return utilisateurRepository.save(u);
    }

    private Praticien createPraticien(Cabinet cab, Utilisateur u, String nom, String prenom, String spec, String bio, String ordre, Long tarif, String color) {
        Praticien p = new Praticien();
        p.setCabinet(cab);
        p.setUtilisateur(u);
        p.setNom(nom);
        p.setPrenom(prenom);
        p.setSpecialite(spec);
        p.setBio(bio);
        p.setNumeroOrdre(ordre);
        p.setTarifConsultationFcfa(tarif);
        p.setCouleurAgenda(color);
        p.setActif(true);
        return praticienRepository.save(p);
    }

    private MotifConsultation createMotif(Cabinet cab, String libelle, int duree, Long tarif) {
        MotifConsultation m = new MotifConsultation();
        m.setCabinet(cab);
        m.setLibelle(libelle);
        m.setDureeMinutes(duree);
        m.setTarifFcfa(tarif);
        m.setActif(true);
        return motifRepository.save(m);
    }

    private void createTarif(Cabinet cab, String code, String libelle, Long tarif) {
        TarifActe t = new TarifActe();
        t.setCabinet(cab);
        t.setCode(code);
        t.setLibelle(libelle);
        t.setTarifFcfa(tarif);
        t.setActif(true);
        tarifActeRepository.save(t);
    }

    private Patient createPatient(Cabinet cab, String nom, String prenom, String tel, String email, LocalDate dob, Sexe sexe, String addr, String assNom, String assNum, LocalDate derniere) {
        Patient p = new Patient();
        p.setCabinet(cab);
        p.setNom(nom);
        p.setPrenom(prenom);
        p.setTelephone(tel);
        p.setEmail(email);
        p.setDateNaissance(dob);
        p.setSexe(sexe);
        p.setAdresse(addr);
        p.setAssuranceNom(assNom);
        p.setAssuranceNumero(assNum);
        p.setRappelSmsActif(true);
        p.setConsentementDonnees(true);
        p.setConsentementDate(Instant.now());
        p.setDerniereVisite(derniere);
        return patientRepository.save(p);
    }

    private List<Creneau> createDaySlots(Cabinet cab, Praticien prat, LocalDate date, LocalTime start, LocalTime end, int quota) {
        Disponibilite d = new Disponibilite();
        d.setCabinet(cab);
        d.setPraticien(prat);
        d.setDateDisponibilite(date);
        d.setHeureDebut(start);
        d.setHeureFin(end);
        d.setDureeCreneauMinutes(30);
        d.setNote("Vacation standard");
        d = disponibiliteRepository.save(d);

        List<Creneau> slots = new ArrayList<>();
        LocalTime cursor = start;
        while (!cursor.plusMinutes(30).isAfter(end)) {
            Creneau c = new Creneau();
            c.setCabinet(cab);
            c.setPraticien(prat);
            c.setDisponibilite(d);
            c.setDateCreneau(date);
            c.setHeureDebut(cursor);
            c.setHeureFin(cursor.plusMinutes(30));
            c.setQuota(quota);
            c.setStatut(StatutCreneau.OUVERT);
            slots.add(creneauRepository.save(c));
            cursor = cursor.plusMinutes(30);
        }
        return slots;
    }

    private RendezVous createRdv(Cabinet cab, Patient pat, Praticien prat, Creneau slot, MotifConsultation motif, StatutRendezVous statut, SourceReservation src, String notes) {
        RendezVous r = new RendezVous();
        r.setCabinet(cab);
        r.setPatient(pat);
        r.setPraticien(prat);
        r.setCreneau(slot);
        r.setMotif(motif);
        r.setMotifLibelle(motif.getLibelle());
        r.setDateRdv(slot.getDateCreneau());
        r.setHeureDebut(slot.getHeureDebut());
        r.setHeureFin(slot.getHeureFin());
        r.setStatut(statut);
        r.setSource(src);
        r.setNotes(notes);
        if (statut == StatutRendezVous.ARRIVE || statut == StatutRendezVous.EN_CONSULTATION || statut == StatutRendezVous.TERMINE) {
            r.setArriveA(Instant.now().minus(1, ChronoUnit.HOURS));
        }
        if (statut == StatutRendezVous.TERMINE) {
            r.setTermineA(Instant.now().minus(30, ChronoUnit.MINUTES));
        }
        return rendezVousRepository.save(r);
    }

    private Facture createFactureAndPayment(Cabinet cab, Patient pat, RendezVous rdv, LocalDate emission, long total, long paye, ModePaiement mode, Utilisateur caissiere) {
        long seq = factureRepository.countByCabinetId(cab.getId()) + 1;
        Facture f = new Facture();
        f.setCabinet(cab);
        f.setNumeroFacture(String.format("FAC-%d-%04d", emission.getYear(), seq));
        f.setPatient(pat);
        f.setRendezVous(rdv);
        f.setDateEmission(emission);
        f.setDateEcheance(emission.plusDays(7));
        f.setMontantTotalFcfa(total);
        f.setMontantPayeFcfa(paye);
        if (paye >= total) {
            f.setStatut(StatutFacture.PAYEE);
        } else if (emission.plusDays(7).isBefore(LocalDate.now(ABIDJAN))) {
            f.setStatut(StatutFacture.EN_RETARD);
        } else {
            f.setStatut(StatutFacture.EN_ATTENTE);
        }

        LigneFacture lf = new LigneFacture();
        lf.setFacture(f);
        lf.setLibelle(rdv.getMotifLibelle());
        lf.setQuantite(1);
        lf.setPrixUnitaireFcfa(total);
        lf.setMontantLigneFcfa(total);
        f.getLignes().add(lf);
        f = factureRepository.save(f);

        if (paye > 0) {
            Paiement p = new Paiement();
            p.setCabinet(cab);
            p.setFacture(f);
            p.setMontantFcfa(paye);
            p.setModePaiement(mode);
            p.setReferenceTransaction(mode == ModePaiement.ESPECES ? "CAISSE" : "TX-" + f.getId());
            p.setDatePaiement(emission.atTime(10, 30).atZone(ABIDJAN).toInstant());
            p.setEnregistreParId(caissiere.getId());
            p.setEnregistreParNom(caissiere.getNomComplet());
            paiementRepository.save(p);
        }
        return f;
    }

    private void createHistoricalClosure(Cabinet cab, LocalDate date, Utilisateur caissiere) {
        Instant start = date.atStartOfDay(ABIDJAN).toInstant();
        Instant end = date.plusDays(1).atStartOfDay(ABIDJAN).toInstant();
        List<Paiement> list = paiementRepository.findByCabinetIdAndDatePaiementRange(cab.getId(), start, end);
        if (list.isEmpty()) return;

        long esp = 0, om = 0, mtn = 0, wave = 0, cb = 0;
        for (Paiement p : list) {
            switch (p.getModePaiement()) {
                case ESPECES -> esp += p.getMontantFcfa();
                case ORANGE_MONEY -> om += p.getMontantFcfa();
                case MTN_MOMO -> mtn += p.getMontantFcfa();
                case WAVE -> wave += p.getMontantFcfa();
                case CARTE_BANCAIRE -> cb += p.getMontantFcfa();
            }
        }
        ClotureJournee cl = new ClotureJournee();
        cl.setCabinet(cab);
        cl.setDateCloture(date);
        cl.setTotalEspecesFcfa(esp);
        cl.setTotalOrangeMoneyFcfa(om);
        cl.setTotalMtnMomoFcfa(mtn);
        cl.setTotalWaveFcfa(wave);
        cl.setTotalCarteBancaireFcfa(cb);
        cl.setTotalGeneralFcfa(esp + om + mtn + wave + cb);
        cl.setNombrePaiements(list.size());
        cl.setClotureParId(caissiere.getId());
        cl.setClotureParNom(caissiere.getNomComplet());
        cl.setVerrouillee(true);
        clotureJourneeRepository.save(cl);
    }
}
