package ci.moncabinet.modules.tenant.service;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.agenda.domain.MotifConsultation;
import ci.moncabinet.modules.agenda.repository.MotifConsultationRepository;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.auth.repository.UtilisateurRepository;
import ci.moncabinet.modules.auth.service.AuthService;
import ci.moncabinet.modules.notification.service.AppNotificationService;
import ci.moncabinet.modules.superadmin.service.PlatformSettingsService;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.*;
import ci.moncabinet.modules.tenant.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class OnboardingService {

    private static final ZoneId ABIDJAN = ZoneId.of("Africa/Abidjan");
    private static final String DOSSIER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    public static final String PENDING_PASSWORD_HASH = "{PENDING_CABINET_ACTIVATION}";

    private final CabinetRepository cabinetRepository;
    private final AbonnementRepository abonnementRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final CabinetDossierRepository dossierRepository;
    private final CabinetDocumentRepository documentRepository;
    private final CabinetDossierHistoryRepository historyRepository;
    private final MotifConsultationRepository motifRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;
    private final AppNotificationService notificationService;
    private final PlatformSettingsService platformSettingsService;
    private final OnboardingDocumentStorageService documentStorageService;

    public OnboardingService(
            CabinetRepository cabinetRepository,
            AbonnementRepository abonnementRepository,
            UtilisateurRepository utilisateurRepository,
            CabinetDossierRepository dossierRepository,
            CabinetDocumentRepository documentRepository,
            CabinetDossierHistoryRepository historyRepository,
            MotifConsultationRepository motifRepository,
            PasswordEncoder passwordEncoder,
            ObjectMapper objectMapper,
            AppNotificationService notificationService,
            PlatformSettingsService platformSettingsService,
            OnboardingDocumentStorageService documentStorageService
    ) {
        this.cabinetRepository = cabinetRepository;
        this.abonnementRepository = abonnementRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.dossierRepository = dossierRepository;
        this.documentRepository = documentRepository;
        this.historyRepository = historyRepository;
        this.motifRepository = motifRepository;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
        this.notificationService = notificationService;
        this.platformSettingsService = platformSettingsService;
        this.documentStorageService = documentStorageService;
    }

    @Transactional
    public CabinetDossierDetailDto registerCabinet(CabinetRegistrationRequest req) {
        platformSettingsService.requireCabinetRegistrationEnabled();
        if (req.documents() != null && !req.documents().isEmpty()) {
            throw new BusinessException(
                    "DOCUMENT_UPLOAD_UNAVAILABLE",
                    "Le dépôt sécurisé des documents n'est pas disponible pour le moment."
            );
        }
        if (!utilisateurRepository.findAllByEmailIgnoreCase(req.responsableEmail().trim()).isEmpty()) {
            throw new BusinessException("EMAIL_EXISTS", "Un compte utilisateur avec cette adresse e-mail existe déjà.");
        }

        if ((req.latitude() == null) != (req.longitude() == null)) {
            throw new BusinessException(
                    "COORDINATES_INCOMPLETE",
                    "La latitude et la longitude doivent être renseignées ensemble."
            );
        }

        String slug = generateUniqueSlug(req.cabinetNom());
        LocalDate today = LocalDate.now(ABIDJAN);

        Cabinet cabinet = new Cabinet();
        cabinet.setSlug(slug);
        cabinet.setNom(req.cabinetNom().trim());
        cabinet.setSlogan("Votre cabinet, mieux organisé.");
        cabinet.setTypeEtablissement(req.typeEtablissement().trim());
        cabinet.setSpecialitePrincipale(req.specialitePrincipale().trim());
        cabinet.setAdresse(req.adresse().trim());
        cabinet.setCommune(req.commune().trim());
        cabinet.setVille(req.ville().trim());
        cabinet.setLatitude(req.latitude());
        cabinet.setLongitude(req.longitude());
        cabinet.setTelephone(AuthService.normalizePhone(req.telephonePro()));
        cabinet.setEmail(req.emailPro().trim().toLowerCase());
        cabinet.setHoraires(req.horaires() != null && !req.horaires().isBlank()
                ? req.horaires().trim()
                : "Lun - Sam • 07:30 - 19:00");
        cabinet.setResponsableMedicoLegal(req.responsableMedicoLegal());
        cabinet.setDateCreationEtablissement(req.dateCreationEtablissement());
        cabinet.setActif(false); // Activated upon Super Admin approval
        cabinet = cabinetRepository.save(cabinet);

        boolean isSolo = req.typePromoteur() == TypePromoteur.PHYSIQUE;

        Abonnement abo = new Abonnement();
        abo.setCabinet(cabinet);
        abo.setStatut(StatutAbonnement.ESSAI);
        abo.setPlanCode(isSolo ? "SOLO" : "ESSENTIEL");
        abo.setPlanNom(isSolo ? "Praticien indépendant" : "Cabinet Essentiel");
        abo.setTarifAnnuelFcfa(isSolo ? 180000L : 350000L);
        abo.setDateDebut(today);
        abo.setDateFinEssai(today.plusDays(30));
        abo.setDateEcheance(today.plusDays(30));
        abonnementRepository.save(abo);

        Utilisateur resp = new Utilisateur();
        resp.setCabinet(cabinet);
        resp.setNom(req.responsableNom().trim());
        resp.setPrenom(req.responsablePrenom().trim());
        resp.setEmail(req.responsableEmail().trim().toLowerCase());
        resp.setTelephone(AuthService.normalizePhone(req.responsableTelephone()));
        resp.setPasswordHash(PENDING_PASSWORD_HASH);
        resp.setRoles(isSolo ? Set.of(Role.RESPONSABLE, Role.PRATICIEN) : Set.of(Role.RESPONSABLE));
        resp.setActif(false);
        utilisateurRepository.save(resp);

        // Default consultation motif
        MotifConsultation motif = new MotifConsultation();
        motif.setCabinet(cabinet);
        motif.setLibelle("Consultation " + req.specialitePrincipale().trim());
        motif.setDureeMinutes(30);
        motif.setTarifFcfa(15000L);
        motif.setActif(true);
        motifRepository.save(motif);

        String dossierNum = nextDossierNumber();
        CabinetDossier dossier = new CabinetDossier();
        dossier.setCabinet(cabinet);
        dossier.setNumeroDossier(dossierNum);
        dossier.setStatut(StatutDossierCabinet.DOCUMENTS_MANQUANTS);
        dossier.setTypePromoteur(req.typePromoteur());
        dossier.setRaisonSociale(req.raisonSociale());
        dossier.setFormeJuridique(req.formeJuridique());
        dossier.setNumeroRccm(req.numeroRccm());
        dossier.setNumeroDfe(req.numeroDfe());
        dossier.setRepresentantLegal(req.representantLegal());
        dossier.setPromoteurNom(req.promoteurNom() != null ? req.promoteurNom() : resp.getNomComplet());
        dossier.setPromoteurTelephone(req.promoteurTelephone() != null ? req.promoteurTelephone() : resp.getTelephone());
        dossier.setPromoteurEmail(resp.getEmail());
        dossier.setPromoteurCni(req.promoteurCni());
        dossier.setNumeroOrdre(req.numeroOrdre() != null && !req.numeroOrdre().isBlank()
                ? req.numeroOrdre().trim()
                : null);
        boolean cguAccepted = Boolean.TRUE.equals(req.cguAcceptees());
        dossier.setCguAcceptees(cguAccepted);
        dossier.setCguAccepteesLe(cguAccepted ? Instant.now() : null);
        dossier.setDateSoumission(Instant.now());
        dossier = dossierRepository.save(dossier);

        List<DocumentUploadItem> docs = defaultDocsForType(req.typePromoteur());

        for (DocumentUploadItem item : docs) {
            CabinetDocument doc = new CabinetDocument();
            doc.setDossier(dossier);
            doc.setCodeType(item.codeType());
            doc.setLibelle(item.libelle());
            doc.setDescription(item.description());
            doc.setNomFichier(item.nomFichier());
            doc.setTailleLabel(item.tailleLabel());
            doc.setStatut(StatutDocumentDossier.EN_ATTENTE);
            documentRepository.save(doc);
        }

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(dossier);
        h.setEvenement("Demande enregistrée");
        h.setAuteur(resp.getNomComplet());
        h.setDetails(docs.size() + " pièces justificatives restent à fournir");
        h.setDateEvenement(Instant.now());
        historyRepository.save(h);

        notificationService.notifyPlatformAdmins(
                isSolo ? "Nouvelle demande praticien indépendant" : "Nouvelle demande de cabinet",
                req.cabinetNom().trim() + " a soumis une demande d'inscription.",
                "/super-admin/verifications"
        );

        return toDetailDto(dossierRepository.findById(dossier.getId()).orElseThrow(), true);
    }

    @Transactional(readOnly = true)
    public CabinetDossierDetailDto getDossierTracking(String numeroDossier) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(numeroDossier.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable : " + numeroDossier));
        return toDetailDto(dossier, true);
    }

    @Transactional
    public CabinetDossierDetailDto uploadDocument(String numeroDossier, Long docId, MultipartFile file) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(numeroDossier.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable : " + numeroDossier));
        if (dossier.getStatut() == StatutDossierCabinet.APPROUVE
                || dossier.getStatut() == StatutDossierCabinet.REJETE
                || dossier.getStatut() == StatutDossierCabinet.SUSPENDU) {
            throw new BusinessException("DOSSIER_LOCKED", "Les pièces ne peuvent plus être modifiées pour ce statut de dossier.");
        }

        CabinetDocument doc = documentRepository.findById(docId)
                .filter(d -> d.getDossier().getId().equals(dossier.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Pièce justificative introuvable."));

        if (doc.getStatut() == StatutDocumentDossier.VALIDE) {
            throw new BusinessException("DOCUMENT_ALREADY_VALIDATED", "Cette pièce a déjà été validée.");
        }

        OnboardingDocumentStorageService.StoredDocument stored = documentStorageService.store(dossier.getId(), file);
        doc.setNomFichier(stored.originalFilename());
        doc.setStoragePath(stored.storagePath());
        doc.setContentType(stored.contentType());
        doc.setTailleOctets(stored.sizeBytes());
        doc.setTailleLabel(stored.sizeLabel());
        doc.setStatut(StatutDocumentDossier.DEPOSE);
        doc.setCommentaire(null);
        documentRepository.save(doc);

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(dossier);
        h.setEvenement("Pièce déposée : " + doc.getLibelle());
        h.setAuteur(dossier.getPromoteurNom() != null ? dossier.getPromoteurNom() : "Promoteur");
        h.setDetails(stored.originalFilename() + " (" + stored.sizeLabel() + ")");
        h.setDateEvenement(Instant.now());
        historyRepository.save(h);

        List<CabinetDocument> allDocs = documentRepository.findByDossierIdOrderByIdAsc(dossier.getId());
        boolean allProvided = allDocs.stream()
                .allMatch(d -> d.getStatut() == StatutDocumentDossier.DEPOSE || d.getStatut() == StatutDocumentDossier.VALIDE);
        if (allProvided) {
            if (dossier.getStatut() == StatutDossierCabinet.DOCUMENTS_MANQUANTS) {
                dossier.setStatut(StatutDossierCabinet.SOUMIS);
                dossierRepository.save(dossier);
                notificationService.notifyPlatformAdmins(
                        "Dossier complet soumis",
                        dossier.getCabinet().getNom() + " a déposé toutes les pièces justificatives.",
                        "/super-admin/verifications"
                );
            } else if (dossier.getStatut() == StatutDossierCabinet.COMPLEMENT_DEMANDE) {
                dossier.setStatut(StatutDossierCabinet.EN_VERIFICATION);
                dossierRepository.save(dossier);
                notificationService.notifyPlatformAdmins(
                        "Complément de dossier reçu",
                        dossier.getCabinet().getNom() + " a transmis les pièces complémentaires.",
                        "/super-admin/verifications"
                );
            }
        }

        return toDetailDto(dossierRepository.findById(dossier.getId()).orElseThrow(), true);
    }

    @Transactional
    public CabinetDossierDetailDto activateCabinetAccount(CabinetActivationRequest req) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(req.numeroDossier().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable."));
        if (dossier.getStatut() != StatutDossierCabinet.APPROUVE) {
            throw new BusinessException("DOSSIER_NOT_APPROVED", "La création du mot de passe est disponible uniquement après approbation du dossier.");
        }

        if (dossier.getActivationToken() != null
                && req.activationToken() != null
                && !req.activationToken().isBlank()) {
            boolean matches = MessageDigest.isEqual(
                    dossier.getActivationToken().getBytes(StandardCharsets.UTF_8),
                    req.activationToken().trim().getBytes(StandardCharsets.UTF_8)
            );
            if (!matches) {
                throw new BusinessException("INVALID_ACTIVATION_TOKEN", "Le jeton d'activation fourni est invalide.");
            }
        }

        String email = req.email().trim().toLowerCase();
        if (dossier.getPromoteurEmail() == null
                || !dossier.getPromoteurEmail().equalsIgnoreCase(email)) {
            throw new BusinessException("ACTIVATION_EMAIL_MISMATCH", "Cette adresse e-mail ne correspond pas au responsable du dossier.");
        }

        Utilisateur responsible = utilisateurRepository
                .findByCabinetIdAndEmailIgnoreCase(dossier.getCabinet().getId(), email)
                .orElseThrow(() -> new ResourceNotFoundException("Compte responsable introuvable."));
        if (!PENDING_PASSWORD_HASH.equals(responsible.getPasswordHash())) {
            throw new BusinessException("ACCOUNT_ALREADY_ACTIVATED", "Le mot de passe de ce compte a déjà été créé.");
        }

        responsible.setPasswordHash(passwordEncoder.encode(req.password()));
        responsible.setActif(true);
        utilisateurRepository.save(responsible);
        dossier.setActivationToken(null);
        dossierRepository.save(dossier);
        dossier.getCabinet().setActif(true);
        cabinetRepository.save(dossier.getCabinet());
        return toDetailDto(dossier, true);
    }

    @Transactional(readOnly = true)
    public OnboardingChecklistDto getChecklist(Long cabinetId) {
        Cabinet c = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        return toChecklistDto(c);
    }

    @Transactional
    public OnboardingChecklistDto updateChecklist(Long cabinetId, UpdateChecklistRequest req) {
        Cabinet c = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        c.setChecklistInfoOk(req.infoOk());
        c.setChecklistHorairesOk(req.horairesOk());
        c.setChecklistEquipeOk(req.equipeOk());
        c.setChecklistTarifsOk(req.tarifsOk());
        cabinetRepository.save(c);
        return toChecklistDto(c);
    }

    @Transactional(readOnly = true)
    public RolePermissionsMatrixDto getPermissionsMatrix(Long cabinetId) {
        Cabinet c = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        if (c.getPermissionsJson() != null && !c.getPermissionsJson().isBlank()) {
            try {
                List<RolePermissionRow> rows = objectMapper.readValue(c.getPermissionsJson(), new TypeReference<>() {});
                return new RolePermissionsMatrixDto(rows);
            } catch (Exception ignored) {
            }
        }
        return new RolePermissionsMatrixDto(defaultPermissions());
    }

    @Transactional
    public RolePermissionsMatrixDto updatePermissionsMatrix(Long cabinetId, RolePermissionsMatrixDto req) {
        Cabinet c = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        try {
            c.setPermissionsJson(objectMapper.writeValueAsString(req.rows()));
            cabinetRepository.save(c);
            return req;
        } catch (Exception e) {
            throw new BusinessException("PERMISSIONS_SERIALIZE_ERROR", "Impossible d'enregistrer les permissions.");
        }
    }

    public CabinetDossierDetailDto toDetailDto(CabinetDossier d) {
        return toDetailDto(d, false);
    }

    public CabinetDossierDetailDto toDetailDto(CabinetDossier d, boolean maskSensitive) {
        Cabinet c = d.getCabinet();
        boolean passwordAccountActivated = d.getPromoteurEmail() != null
                && utilisateurRepository
                        .findByCabinetIdAndEmailIgnoreCase(c.getId(), d.getPromoteurEmail())
                        .map(user -> user.isActif() && !PENDING_PASSWORD_HASH.equals(user.getPasswordHash()))
                        .orElse(false);
        List<CabinetDocumentDto> docs = documentRepository.findByDossierIdOrderByIdAsc(d.getId()).stream()
                .map(doc -> new CabinetDocumentDto(
                        doc.getId(), doc.getCodeType(), doc.getLibelle(), doc.getDescription(),
                        doc.getNomFichier(), doc.getTailleLabel(), doc.getContentType(),
                        doc.getStoragePath() != null && !doc.getStoragePath().isBlank(),
                        doc.getStatut(), doc.getCommentaire()
                )).toList();

        List<CabinetDossierHistoryDto> hist = historyRepository.findByDossierIdOrderByDateEvenementDesc(d.getId()).stream()
                .map(h -> new CabinetDossierHistoryDto(
                        h.getId(), h.getEvenement(), h.getAuteur(), h.getDetails(), h.getDateEvenement()
                )).toList();

        return new CabinetDossierDetailDto(
                d.getId(), c.getId(), c.getSlug(), c.getNom(), c.getTypeEtablissement(), c.getSpecialitePrincipale(),
                c.getAdresse(), c.getCommune(), c.getVille(),
                maskSensitive ? maskPhone(c.getTelephone()) : c.getTelephone(),
                maskSensitive ? maskEmail(c.getEmail()) : c.getEmail(),
                c.getHoraires(),
                c.getDateCreationEtablissement(),
                c.getResponsableMedicoLegal(),
                d.getNumeroDossier(), d.getStatut(), d.getTypePromoteur(), d.getRaisonSociale(), d.getFormeJuridique(),
                maskSensitive ? maskId(d.getNumeroRccm()) : d.getNumeroRccm(),
                maskSensitive ? maskId(d.getNumeroDfe()) : d.getNumeroDfe(),
                d.getRepresentantLegal(), d.getPromoteurNom(),
                maskSensitive ? maskPhone(d.getPromoteurTelephone()) : d.getPromoteurTelephone(),
                maskSensitive ? maskEmail(d.getPromoteurEmail()) : d.getPromoteurEmail(),
                maskSensitive ? maskId(d.getPromoteurCni()) : d.getPromoteurCni(),
                d.getNumeroOrdre(),
                d.isCguAcceptees(),
                d.getCguAccepteesLe(),
                passwordAccountActivated, d.getMotifDecision(), d.getVerifiePar(),
                d.getDateSoumission(), d.getDateDecision(), docs, hist
        );
    }

    private String maskEmail(String email) {
        if (email == null || email.isBlank() || !email.contains("@")) return email;
        String[] parts = email.split("@", 2);
        String local = parts[0];
        String maskedLocal = local.length() <= 2
                ? local.charAt(0) + "***"
                : local.substring(0, 2) + "***";
        return maskedLocal + "@" + parts[1];
    }

    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 6) return phone;
        return phone.substring(0, 4) + "••••" + phone.substring(phone.length() - 2);
    }

    private String maskId(String value) {
        if (value == null || value.isBlank()) return value;
        if (value.length() <= 4) return "••••";
        return "••••" + value.substring(value.length() - 4);
    }

    private OnboardingChecklistDto toChecklistDto(Cabinet c) {
        int done = (c.isChecklistInfoOk() ? 1 : 0)
                + (c.isChecklistHorairesOk() ? 1 : 0)
                + (c.isChecklistEquipeOk() ? 1 : 0)
                + (c.isChecklistTarifsOk() ? 1 : 0);
        return new OnboardingChecklistDto(
                c.isChecklistInfoOk(), c.isChecklistHorairesOk(),
                c.isChecklistEquipeOk(), c.isChecklistTarifsOk(),
                done, 4
        );
    }

    private List<RolePermissionRow> defaultPermissions() {
        return List.of(
                new RolePermissionRow("DOSSIERS_MEDICAUX", "Dossiers médicaux & ordonnances", false, true, false, false),
                new RolePermissionRow("AGENDA_RDV", "Agenda & prise de rendez-vous", true, true, true, false),
                new RolePermissionRow("PATIENTS_ADMIN", "Fiches administratives patients", true, true, true, false),
                new RolePermissionRow("FACTURATION_CAISSE", "Facturation & encaissements", true, false, false, true),
                new RolePermissionRow("CLOTURE_CAISSE", "Clôture & réouverture caisse", true, false, false, true),
                new RolePermissionRow("PARAMETRES_EQUIPE", "Paramètres & gestion équipe", true, false, false, false)
        );
    }

    private List<DocumentUploadItem> defaultDocsForType(TypePromoteur type) {
        if (type == TypePromoteur.MORALE) {
            return List.of(
                    new DocumentUploadItem("ARRETE_OUVERTURE", "Arrêté ministériel d'autorisation d'ouverture", "Délivré par le Ministère de la Santé (MSHPCMU).",                     null, null),
                    new DocumentUploadItem("RCCM_DFE", "Attestation de conformité & RCCM / DFE", "Pièces juridiques de la société.", null, null),
                    new DocumentUploadItem("ORDRE_CNI", "CNI du promoteur & Attestation ordinale", "Justificatif d'identité et attestation à l'Ordre.", null, null)
            );
        }
        return List.of(
                new DocumentUploadItem("AUTORISATION_EXERCICE", "Autorisation officielle d'exercice", "Document officiel indiquant le droit d'exercer.", null, null),
                new DocumentUploadItem("ORDRE_CNI", "CNI / Passeport & Inscription à l'Ordre", "Pièce d'identité et justificatif d'inscription ordinale.", null, null),
                new DocumentUploadItem("JUSTIFICATIF_LOCAL", "Justificatif du local / Diplôme (optionnel)", "Bail, attestation de domiciliation ou diplôme complémentaire.", null, null)
        );
    }

    private String generateUniqueSlug(String nom) {
        String normalized = Normalizer.normalize(nom, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (normalized.isBlank()) normalized = "cabinet";
        String base = normalized.length() > 60 ? normalized.substring(0, 60) : normalized;
        String candidate = base;
        int i = 2;
        while (cabinetRepository.existsBySlug(candidate)) {
            candidate = base + "-" + i++;
        }
        return candidate;
    }

    private String nextDossierNumber() {
        String candidate = generateDossierCode();
        while (dossierRepository.findByNumeroDossierIgnoreCase(candidate).isPresent()) {
            candidate = generateDossierCode();
        }
        return candidate;
    }

    private String generateDossierCode() {
        StringBuilder sb = new StringBuilder("MC-CI-2026-");
        for (int i = 0; i < 8; i++) {
            sb.append(DOSSIER_ALPHABET.charAt(SECURE_RANDOM.nextInt(DOSSIER_ALPHABET.length())));
        }
        return sb.toString();
    }

    public static String generateActivationToken() {
        StringBuilder sb = new StringBuilder(32);
        for (int i = 0; i < 32; i++) {
            sb.append(DOSSIER_ALPHABET.charAt(SECURE_RANDOM.nextInt(DOSSIER_ALPHABET.length())));
        }
        return sb.toString();
    }
}
