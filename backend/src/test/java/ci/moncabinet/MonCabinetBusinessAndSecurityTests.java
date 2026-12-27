package ci.moncabinet;

import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.billing.domain.ModePaiement;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class MonCabinetBusinessAndSecurityTests {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired CabinetRepository cabinetRepository;
    @Autowired CabinetDossierRepository cabinetDossierRepository;
    @Autowired PraticienRepository praticienRepository;
    @Autowired PatientRepository patientRepository;
    @Autowired CreneauRepository creneauRepository;
    @Autowired RendezVousRepository rendezVousRepository;
    @Autowired FactureRepository factureRepository;
    @Autowired UtilisateurRepository utilisateurRepository;
    @Autowired AppNotificationRepository appNotificationRepository;
    @Autowired PasswordEncoder passwordEncoder;

    private String loginAndGetToken(String email, String password, String slug) throws Exception {
        String body = objectMapper.writeValueAsString(new LoginPayload(email, password, slug));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }

    private record LoginPayload(String email, String password, String cabinetSlug) {}

    @Test
    @Transactional
    void public_map_only_returns_active_approved_published_and_verified_establishments() throws Exception {
        Cabinet cabinet = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        CabinetDossier dossier = cabinetDossierRepository.findByCabinetId(cabinet.getId()).orElseThrow();

        cabinet.setLatitude(5.345);
        cabinet.setLongitude(-4.025);
        cabinet.setCoordonneesValidees(true);
        cabinet.setProfilPublie(true);
        cabinet.setActif(true);
        cabinetRepository.save(cabinet);

        String publishedResponse = mockMvc.perform(get("/api/public/establishments/map"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        JsonNode published = objectMapper.readTree(publishedResponse);
        assertThat(published).hasSize(1);
        assertThat(published.get(0).get("slug").asText()).isEqualTo("horizon-abidjan");
        assertThat(published.get(0).get("specialites").toString()).contains("Pédiatrie");

        dossier.setStatut(StatutDossierCabinet.EN_VERIFICATION);
        cabinetDossierRepository.save(dossier);
        mockMvc.perform(get("/api/public/establishments/map"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));

        dossier.setStatut(StatutDossierCabinet.APPROUVE);
        cabinetDossierRepository.save(dossier);
        cabinet.setCoordonneesValidees(false);
        cabinetRepository.save(cabinet);
        mockMvc.perform(get("/api/public/establishments/map"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void patient_only_users_must_use_the_sms_login_flow() throws Exception {
        Cabinet cabinet = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        Utilisateur patientUser = new Utilisateur();
        patientUser.setCabinet(cabinet);
        patientUser.setNom("Patient");
        patientUser.setPrenom("Test");
        patientUser.setEmail("patient-login-flow@horizon.ci");
        patientUser.setTelephone("+2250700000099");
        patientUser.setPasswordHash(passwordEncoder.encode("PatientPassword2026!"));
        patientUser.setRoles(Set.of(Role.PATIENT));
        patientUser.setPatientId(1L);
        utilisateurRepository.save(patientUser);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new LoginPayload("patient-login-flow@horizon.ci", "PatientPassword2026!", "horizon-abidjan")
                        )))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PATIENT_LOGIN_VIA_SMS_REQUIRED"));
    }

    @Test
    @Transactional
    void patient_registration_uses_sms_verification_and_booking_requires_matching_patient_session() throws Exception {
        String cabinetSlug = "horizon-abidjan";
        String telephone = "+2250100000088";

        String smsResponse = mockMvc.perform(post("/api/public/cabinets/" + cabinetSlug + "/sms-code")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("telephone", telephone))))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        String code = objectMapper.readTree(smsResponse).get("devCodePreview").asText();

        String registrationBody = objectMapper.writeValueAsString(Map.of(
                "nom", "Test",
                "prenom", "Inscription",
                "telephone", telephone,
                "email", "patient-inscription-test@horizon.ci",
                "code", code,
                "consentementDonnees", true
        ));
        MvcResult registration = mockMvc.perform(post("/api/public/cabinets/" + cabinetSlug + "/patient-registration")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registrationBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.roles[0]").value("PATIENT"))
                .andReturn();
        String patientToken = objectMapper.readTree(registration.getResponse().getContentAsString())
                .get("accessToken").asText();

        Cabinet cabinet = cabinetRepository.findBySlug(cabinetSlug).orElseThrow();
        Praticien practitioner = praticienRepository
                .findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(cabinet.getId())
                .get(0);
        Creneau slot = new Creneau();
        slot.setCabinet(cabinet);
        slot.setPraticien(practitioner);
        slot.setDateCreneau(LocalDate.now().plusDays(10));
        slot.setHeureDebut(LocalTime.of(11, 0));
        slot.setHeureFin(LocalTime.of(11, 30));
        slot.setQuota(1);
        slot.setStatut(StatutCreneau.OUVERT);
        slot = creneauRepository.save(slot);

        String bookingBody = objectMapper.writeValueAsString(Map.of(
                "creneauId", slot.getId(),
                "motifLibelle", "Consultation",
                "nom", "Test",
                "prenom", "Inscription",
                "telephone", telephone,
                "email", "patient-inscription-test@horizon.ci",
                "rappelSmsActif", true,
                "consentementDonnees", true
        ));
        mockMvc.perform(post("/api/public/cabinets/" + cabinetSlug + "/rendez-vous")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookingBody))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/public/cabinets/sainte-marie-marcory/rendez-vous")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookingBody))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PATIENT_CABINET_MISMATCH"));

        mockMvc.perform(post("/api/public/cabinets/" + cabinetSlug + "/rendez-vous")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bookingBody))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Rendez-vous confirmé"));

        String managerToken = loginAndGetToken("gerant@horizon.ci", "Horizon2026!", cabinetSlug);
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Nouvelle réservation en ligne"));
    }

    @Test
    void rbac_secretaire_caissiere_and_non_practitioner_responsable_cannot_access_medical_records() throws Exception {
        Cabinet horizon = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        Patient patient = patientRepository.findByCabinetIdOrderByNomAscPrenomAsc(horizon.getId()).get(0);

        String secToken = loginAndGetToken("secretaire@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String caisseToken = loginAndGetToken("caisse@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String gerantToken = loginAndGetToken("gerant@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String drToken = loginAndGetToken("dr.diallo@horizon.ci", "Horizon2026!", "horizon-abidjan");

        // 4. Secrétaire bloquée sur le dossier médical et les ordonnances
        mockMvc.perform(get("/api/medical/dossiers/patient/" + patient.getId())
                        .header("Authorization", "Bearer " + secToken))
                .andExpect(status().isForbidden());

        // 5. Caissière bloquée sur les diagnostics/dossiers et agenda
        mockMvc.perform(get("/api/medical/dossiers/patient/" + patient.getId())
                        .header("Authorization", "Bearer " + caisseToken))
                .andExpect(status().isForbidden());

        // 6. Responsable non praticien bloqué sur le dossier médical
        mockMvc.perform(get("/api/medical/dossiers/patient/" + patient.getId())
                        .header("Authorization", "Bearer " + gerantToken))
                .andExpect(status().isForbidden());

        // Praticien autorisé -> 200 OK et trace créée dans acces_dossier
        mockMvc.perform(get("/api/medical/dossiers/patient/" + patient.getId())
                        .header("Authorization", "Bearer " + drToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patient.id").value(patient.getId()));
    }

    @Test
    void multi_tenant_isolation_prevents_cross_cabinet_access() throws Exception {
        Cabinet horizon = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        Patient horizonPatient = patientRepository.findByCabinetIdOrderByNomAscPrenomAsc(horizon.getId()).get(0);

        // Utilisateur du Cabinet 2 (Clinique Sainte-Marie Marcory)
        String cab2Token = loginAndGetToken("gerant@saintemarie.ci", "SainteMarie2026!", "sainte-marie-marcory");

        // 7. Ne peut consulter ni la fiche administrative ni le dossier médical d'un patient du Cabinet 1
        mockMvc.perform(get("/api/patients/" + horizonPatient.getId())
                        .header("Authorization", "Bearer " + cab2Token))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/medical/dossiers/patient/" + horizonPatient.getId())
                        .header("Authorization", "Bearer " + cab2Token))
                .andExpect(status().isNotFound());
    }

    @Test
    void booking_quota_same_day_rule_and_cancellation_release_work() throws Exception {
        Cabinet horizon = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        Praticien drDiallo = praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(horizon.getId()).get(0);
        ListHolder holder = new ListHolder();
        holder.patients = patientRepository.findByCabinetIdOrderByNomAscPrenomAsc(horizon.getId());

        String secToken = loginAndGetToken("secretaire@horizon.ci", "Horizon2026!", "horizon-abidjan");

        LocalDate testDay = LocalDate.now().plusDays(25);
        Creneau slot1 = new Creneau();
        slot1.setCabinet(horizon);
        slot1.setPraticien(drDiallo);
        slot1.setDateCreneau(testDay);
        slot1.setHeureDebut(LocalTime.of(15, 0));
        slot1.setHeureFin(LocalTime.of(15, 30));
        slot1.setQuota(1);
        slot1.setStatut(StatutCreneau.OUVERT);
        slot1 = creneauRepository.save(slot1);

        Creneau slot2 = new Creneau();
        slot2.setCabinet(horizon);
        slot2.setPraticien(drDiallo);
        slot2.setDateCreneau(testDay);
        slot2.setHeureDebut(LocalTime.of(15, 30));
        slot2.setHeureFin(LocalTime.of(16, 0));
        slot2.setQuota(2);
        slot2.setStatut(StatutCreneau.OUVERT);
        slot2 = creneauRepository.save(slot2);

        Patient p1 = holder.patients.get(0);
        Patient p2 = holder.patients.get(1);

        // Réserver slot1 pour p1 (succès)
        String req1 = String.format("{\"patientId\":%d,\"creneauId\":%d,\"motifLibelle\":\"Test consultation\"}", p1.getId(), slot1.getId());
        MvcResult rdv1Res = mockMvc.perform(post("/api/agenda/rendez-vous")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(req1))
                .andExpect(status().isCreated())
                .andReturn();
        long rdv1Id = objectMapper.readTree(rdv1Res.getResponse().getContentAsString()).get("id").asLong();

        // 1. Impossible de réserver un créneau complet (p2 sur slot1 dont quota = 1)
        String reqFull = String.format("{\"patientId\":%d,\"creneauId\":%d,\"motifLibelle\":\"Test complet\"}", p2.getId(), slot1.getId());
        mockMvc.perform(post("/api/agenda/rendez-vous")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqFull))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SLOT_FULL"));

        // 2. Impossible de créer deux RDV pour le même patient et le même praticien le même jour (p1 sur slot2)
        String reqDup = String.format("{\"patientId\":%d,\"creneauId\":%d,\"motifLibelle\":\"Doublon même jour\"}", p1.getId(), slot2.getId());
        mockMvc.perform(post("/api/agenda/rendez-vous")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqDup))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SAME_DAY_RDV"));

        // 3. L'annulation libère le créneau
        mockMvc.perform(post("/api/agenda/rendez-vous/" + rdv1Id + "/annuler")
                        .header("Authorization", "Bearer " + secToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut").value("ANNULE"));

        Creneau reloaded = creneauRepository.findById(slot1.getId()).orElseThrow();
        assertThat(reloaded.getStatut()).isEqualTo(StatutCreneau.OUVERT);

        // Maintenant p2 peut réserver slot1 libéré
        mockMvc.perform(post("/api/agenda/rendez-vous")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqFull))
                .andExpect(status().isCreated());
    }

    @Test
    void arrival_generates_invoice_full_payment_marks_paid_and_closed_day_blocks_edits() throws Exception {
        Cabinet horizon = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        Praticien drDiallo = praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(horizon.getId()).get(0);
        Patient patient = new Patient();
        patient.setCabinet(horizon);
        patient.setNom("TestFacture");
        patient.setPrenom("Patient");
        patient.setTelephone("+225 07 99 88 77 66");
        patient.setEmail("test.facture@exemple.ci");
        patient.setConsentementDonnees(true);
        patient = patientRepository.save(patient);

        String secToken = loginAndGetToken("secretaire@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String caisseToken = loginAndGetToken("caisse@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String gerantToken = loginAndGetToken("gerant@horizon.ci", "Horizon2026!", "horizon-abidjan");

        LocalDate today = LocalDate.now();
        Creneau slot = new Creneau();
        slot.setCabinet(horizon);
        slot.setPraticien(drDiallo);
        slot.setDateCreneau(today);
        slot.setHeureDebut(LocalTime.of(16, 30));
        slot.setHeureFin(LocalTime.of(17, 0));
        slot.setQuota(2);
        slot.setStatut(StatutCreneau.OUVERT);
        slot = creneauRepository.save(slot);

        String createRdv = String.format("{\"patientId\":%d,\"creneauId\":%d,\"motifLibelle\":\"Test facturation arrivée\"}", patient.getId(), slot.getId());
        MvcResult rdvRes = mockMvc.perform(post("/api/agenda/rendez-vous")
                        .header("Authorization", "Bearer " + secToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createRdv))
                .andExpect(status().isCreated())
                .andReturn();
        long rdvId = objectMapper.readTree(rdvRes.getResponse().getContentAsString()).get("id").asLong();

        // 8. Marquer l'arrivée génère automatiquement une facture EN_ATTENTE
        MvcResult arrRes = mockMvc.perform(post("/api/agenda/rendez-vous/" + rdvId + "/arrivee")
                        .header("Authorization", "Bearer " + secToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut").value("ARRIVE"))
                .andExpect(jsonPath("$.factureId").isNumber())
                .andReturn();
        long factureId = objectMapper.readTree(arrRes.getResponse().getContentAsString()).get("factureId").asLong();

        Facture fac = factureRepository.findById(factureId).orElseThrow();
        assertThat(fac.getStatut()).isEqualTo(StatutFacture.EN_ATTENTE);
        long total = fac.getMontantTotalFcfa();

        // 9. Paiement partiel puis solde -> la facture passe à PAYEE
        long part1 = total / 2;
        long part2 = total - part1;

        mockMvc.perform(post("/api/facturation/factures/" + factureId + "/paiements")
                        .header("Authorization", "Bearer " + caisseToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"montantFcfa\":%d,\"modePaiement\":\"%s\"}", part1, ModePaiement.WAVE.name())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.statut").value("EN_ATTENTE"));

        mockMvc.perform(post("/api/facturation/factures/" + factureId + "/paiements")
                        .header("Authorization", "Bearer " + caisseToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"montantFcfa\":%d,\"modePaiement\":\"%s\"}", part2, ModePaiement.ORANGE_MONEY.name())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.statut").value("PAYEE"));

        // 10. Clôturer la journée puis vérifier qu'aucun paiement ne peut plus être saisi sans réouverture responsable
        MvcResult closeRes = mockMvc.perform(post("/api/facturation/caisse/cloturer")
                        .header("Authorization", "Bearer " + caisseToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verrouillee").value(true))
                .andReturn();
        long clotureId = objectMapper.readTree(closeRes.getResponse().getContentAsString()).get("id").asLong();

        // Créer une nouvelle facture et tenter un paiement alors que la caisse du jour est clôturée -> 409 DAY_CLOSED
        String newFacReq = String.format("{\"patientId\":%d,\"lignes\":[{\"libelle\":\"Soin test\",\"quantite\":1,\"prixUnitaireFcfa\":5000}]}", patient.getId());
        MvcResult fac2Res = mockMvc.perform(post("/api/facturation/factures")
                        .header("Authorization", "Bearer " + caisseToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(newFacReq))
                .andExpect(status().isCreated())
                .andReturn();
        long fac2Id = objectMapper.readTree(fac2Res.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/facturation/factures/" + fac2Id + "/paiements")
                        .header("Authorization", "Bearer " + caisseToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"montantFcfa\":5000,\"modePaiement\":\"ESPECES\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DAY_CLOSED"));

        // La caissière ne peut pas rouvrir elle-même -> 403
        mockMvc.perform(post("/api/facturation/caisse/clotures/" + clotureId + "/reouvrir")
                        .header("Authorization", "Bearer " + caisseToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motif\":\"Tentative sans droit\"}"))
                .andExpect(status().isForbidden());

        // Le responsable peut rouvrir avec motif, débloquant le paiement
        mockMvc.perform(post("/api/facturation/caisse/clotures/" + clotureId + "/reouvrir")
                        .header("Authorization", "Bearer " + gerantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motif\":\"Régularisation fin de journée\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verrouillee").value(false));
    }

    @Test
    void onboarding_registration_tracking_and_super_admin_verification_workflow() throws Exception {
        String gerantToken = loginAndGetToken("gerant@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String superToken = loginAndGetToken("superadmin@moncabinet.ci", "SuperAdmin2026!", null);

        // Un gérant de cabinet ne peut pas accéder au panneau Super Admin -> 403
        mockMvc.perform(get("/api/super-admin/dashboard")
                        .header("Authorization", "Bearer " + gerantToken))
                .andExpect(status().isForbidden());

        // Super Admin accède au dashboard plateforme
        mockMvc.perform(get("/api/super-admin/dashboard")
                        .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.etablissementsActifs").isNumber());

        // Inscription publique d'un nouveau cabinet
        String regPayload = """
                {
                  "responsableNom": "Koffi",
                  "responsablePrenom": "Aubin",
                  "responsableEmail": "aubin.koffi@nouvelleclinique.ci",
                  "responsableTelephone": "+225 07 01 02 03 04",
                  "password": "ClinicPassword2026!",
                  "cabinetNom": "Clinique Nouvelle Espérance",
                  "typeEtablissement": "Clinique de proximité",
                  "specialitePrincipale": "Médecine générale",
                  "adresse": "Boulevard Lagunaire",
                  "commune": "Plateau",
                  "ville": "Abidjan",
                  "telephonePro": "+225 27 20 11 22 33",
                  "emailPro": "contact@nouvelleclinique.ci",
                  "responsableMedicoLegal": "Dr Aubin Koffi",
                  "typePromoteur": "MORALE",
                  "raisonSociale": "ESPERANCE SANTE SARL",
                  "formeJuridique": "SARL",
                  "numeroRccm": "CI-ABJ-2026-B-9991",
                  "numeroDfe": "2699100-A",
                  "representantLegal": "Dr Aubin Koffi"
                }
                """;
        MvcResult regRes = mockMvc.perform(post("/api/public/onboarding/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numeroDossier").isNotEmpty())
                .andExpect(jsonPath("$.statut").value("DOCUMENTS_MANQUANTS"))
                .andExpect(jsonPath("$.documents[0].statut").value("EN_ATTENTE"))
                .andExpect(jsonPath("$.documents[0].nomFichier").value(nullValue()))
                .andReturn();

        JsonNode regJson = objectMapper.readTree(regRes.getResponse().getContentAsString());
        long dossierId = regJson.get("id").asLong();
        String numeroDossier = regJson.get("numeroDossier").asText();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"aubin.koffi@nouvelleclinique.ci\",\"password\":\"ClinicPassword2026!\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));

        // Suivi public du dossier
        mockMvc.perform(get("/api/public/onboarding/suivi/" + numeroDossier))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cabinetNom").value("Clinique Nouvelle Espérance"));

        // Un dossier sans pièce validée ne peut pas être approuvé.
        mockMvc.perform(post("/api/super-admin/verifications/" + dossierId + "/decision")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"statut\":\"APPROUVE\",\"motif\":\"Pièces conformes\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DOCUMENTS_INCOMPLETE"));
    }

    @Test
    void medical_documents_and_consultations_restricted_to_practitioner() throws Exception {
        String secToken = loginAndGetToken("secretaire@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String drToken = loginAndGetToken("dr.diallo@horizon.ci", "Horizon2026!", "horizon-abidjan");

        mockMvc.perform(get("/api/medical/documents")
                        .header("Authorization", "Bearer " + secToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/medical/documents")
                        .header("Authorization", "Bearer " + drToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").isNotEmpty());
    }

    @Test
    @Transactional
    void notifications_are_private_to_the_authenticated_user_and_can_be_marked_read() throws Exception {
        Cabinet cabinet = cabinetRepository.findBySlug("horizon-abidjan").orElseThrow();
        Utilisateur manager = utilisateurRepository
                .findByCabinetIdAndEmailIgnoreCase(cabinet.getId(), "gerant@horizon.ci")
                .orElseThrow();
        Utilisateur secretary = utilisateurRepository
                .findByCabinetIdAndEmailIgnoreCase(cabinet.getId(), "secretaire@horizon.ci")
                .orElseThrow();
        AppNotification managerNotification = createNotification(manager.getId(), "Réservé au responsable");
        AppNotification secretaryNotification = createNotification(secretary.getId(), "Réservé au secrétariat");
        String managerToken = loginAndGetToken("gerant@horizon.ci", "Horizon2026!", "horizon-abidjan");
        String secretaryToken = loginAndGetToken("secretaire@horizon.ci", "Horizon2026!", "horizon-abidjan");

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + secretaryToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Réservé au secrétariat"))
                .andExpect(jsonPath("$[?(@.title == 'Réservé au responsable')]").isEmpty());

        mockMvc.perform(patch("/api/notifications/" + managerNotification.getId() + "/read")
                        .header("Authorization", "Bearer " + secretaryToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/notifications/" + secretaryNotification.getId() + "/read")
                        .header("Authorization", "Bearer " + secretaryToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Réservé au responsable"))
                .andExpect(jsonPath("$[0].read").value(false));
    }

    @Test
    @Transactional
    void super_admin_settings_control_public_cabinet_registration() throws Exception {
        String superToken = loginAndGetToken("superadmin@moncabinet.ci", "SuperAdmin2026!", null);
        String managerToken = loginAndGetToken("gerant@horizon.ci", "Horizon2026!", "horizon-abidjan");

        mockMvc.perform(get("/api/super-admin/platform-settings")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/super-admin/platform-settings")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"cabinetRegistrationEnabled":false,"supportEmail":"Aide@MonCabinet.ci"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cabinetRegistrationEnabled").value(false))
                .andExpect(jsonPath("$.supportEmail").value("aide@moncabinet.ci"));

        mockMvc.perform(get("/api/public/platform-settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cabinetRegistrationEnabled").value(false))
                .andExpect(jsonPath("$.supportEmail").value("aide@moncabinet.ci"));

        mockMvc.perform(post("/api/public/onboarding/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "responsableNom":"Test",
                                  "responsablePrenom":"Cabinet",
                                  "responsableEmail":"test.closed@cabinet.ci",
                                  "responsableTelephone":"+2250701020304",
                                  "cabinetNom":"Cabinet fermé",
                                  "typeEtablissement":"Cabinet médical",
                                  "specialitePrincipale":"Médecine générale",
                                  "adresse":"Abidjan",
                                  "commune":"Cocody",
                                  "ville":"Abidjan",
                                  "telephonePro":"+2252720112233",
                                  "emailPro":"contact@cabinet-ferme.ci",
                                  "typePromoteur":"PHYSIQUE",
                                  "promoteurNom":"Test",
                                  "promoteurTelephone":"+2250701020304",
                                  "promoteurCni":"CI123456"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CABINET_REGISTRATION_CLOSED"));
    }

    private AppNotification createNotification(Long userId, String title) {
        AppNotification notification = new AppNotification();
        notification.setUtilisateurId(userId);
        notification.setTitle(title);
        notification.setMessage("Test de cloisonnement.");
        notification.setCategory("info");
        return appNotificationRepository.save(notification);
    }

    private static class ListHolder {
        java.util.List<Patient> patients;
    }
}
