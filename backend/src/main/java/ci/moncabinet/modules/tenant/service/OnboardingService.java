package ci.moncabinet.modules.tenant.service;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.core.storage.DocumentStorage;
import ci.moncabinet.core.storage.DocumentUploadValidator;
import ci.moncabinet.core.storage.DownloadableFile;
import ci.moncabinet.modules.agenda.domain.MotifConsultation;
import ci.moncabinet.modules.agenda.repository.MotifConsultationRepository;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.auth.repository.UtilisateurRepository;
import ci.moncabinet.modules.auth.service.AuthService;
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
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class OnboardingService {

    private static final ZoneId ABIDJAN = ZoneId.of("Africa/Abidjan");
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
    private final DocumentStorage documentStorage;
    private final DocumentUploadValidator uploadValidator;
    private final SecureRandom secureRandom = new SecureRandom();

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
            DocumentStorage documentStorage,
            DocumentUploadValidator uploadValidator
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
        this.documentStorage = documentStorage;
        this.uploadValidator = uploadValidator;
    }

    @Transactional
    public CabinetDossierDetailDto registerCabinet(CabinetRegistrationRequest req) {
        return registerCabinetInternal(req, Map.of(), false);
    }

    @Transactional
    public CabinetDossierDetailDto registerCabinetWithDocuments(
            CabinetRegistrationRequest req,
            Map<String, MultipartFile> files
    ) {
        return registerCabinetInternal(req, files, true);
    }

    private CabinetDossierDetailDto registerCabinetInternal(
            CabinetRegistrationRequest req,
            Map<String, MultipartFile> files,
            boolean withUploads
    ) {
        if (req.documents() != null && !req.documents().isEmpty()) {
            throw new BusinessException(
                    "DOCUMENT_UPLOAD_UNAVAILABLE",
                    "Les fichiers doivent être transmis en pièces jointes du formulaire."
            );
        }
        if (!utilisateurRepository.findAllByEmailIgnoreCase(req.responsableEmail().trim()).isEmpty()) {
            throw new BusinessException("EMAIL_EXISTS", "Un compte utilisateur avec cette adresse e-mail existe déjà.");
        }

        List<DocumentUploadItem> docs = defaultDocsForType(req.typePromoteur());
        Map<String, DocumentUploadValidator.ValidatedUpload> validatedUploads = new HashMap<>();
        if (withUploads) {
            Set<String> allowedCodes = docs.stream().map(DocumentUploadItem::codeType).collect(java.util.stream.Collectors.toSet());
            for (String key : files.keySet()) {
                if (!allowedCodes.contains(key)) {
                    throw new BusinessException("UNKNOWN_DOCUMENT_TYPE", "Pièce justificative inconnue : " + key);
                }
            }
            for (DocumentUploadItem item : docs) {
                MultipartFile file = files.get(item.codeType());
                if (file == null || file.isEmpty()) {
                    throw new BusinessException("MISSING_DOCUMENT", "Veuillez joindre la pièce : " + item.libelle());
                }
                validatedUploads.put(item.codeType(), uploadValidator.validate(file));
            }
        }
        String rawTrackingToken = generateTrackingToken();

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
        cabinet.setTelephone(AuthService.normalizePhone(req.telephonePro()));
        cabinet.setEmail(req.emailPro().trim().toLowerCase());
        cabinet.setHoraires("Lun - Sam • 07:30 - 19:00");
        cabinet.setResponsableMedicoLegal(req.responsableMedicoLegal());
        cabinet.setDateCreationEtablissement(req.dateCreationEtablissement());
        cabinet.setActif(false); // Activated upon Super Admin approval
        cabinet = cabinetRepository.save(cabinet);

        Abonnement abo = new Abonnement();
        abo.setCabinet(cabinet);
        abo.setStatut(StatutAbonnement.ESSAI);
        abo.setPlanCode("ESSENTIEL");
        abo.setPlanNom("Cabinet Essentiel");
        abo.setTarifAnnuelFcfa(350000L);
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
        resp.setRoles(Set.of(Role.RESPONSABLE));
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
        dossier.setStatut(withUploads ? StatutDossierCabinet.SOUMIS : StatutDossierCabinet.DOCUMENTS_MANQUANTS);
        dossier.setJetonSuiviHash(hashToken(rawTrackingToken));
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
        dossier.setDateSoumission(Instant.now());
        dossier = dossierRepository.save(dossier);

        for (DocumentUploadItem item : docs) {
            CabinetDocument doc = new CabinetDocument();
            doc.setDossier(dossier);
            doc.setCodeType(item.codeType());
            doc.setLibelle(item.libelle());
            doc.setDescription(item.description());
            if (withUploads) {
                DocumentUploadValidator.ValidatedUpload upload = validatedUploads.get(item.codeType());
                DocumentStorage.StoredDocument stored = documentStorage.store(
                        "cabinet-dossiers/" + dossier.getNumeroDossier(), upload.bytes(), upload.extension()
                );
                doc.setNomFichier(upload.filename());
                doc.setTailleLabel(upload.sizeLabel());
                doc.setStorageKey(stored.storageKey());
                doc.setContentType(stored.contentType());
                doc.setTailleOctets(stored.sizeBytes());
                doc.setStatut(StatutDocumentDossier.DEPOSE);
            } else {
                doc.setStatut(StatutDocumentDossier.EN_ATTENTE);
            }
            documentRepository.save(doc);
        }

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(dossier);
        h.setEvenement(withUploads ? "Dossier soumis" : "Demande enregistrée");
        h.setAuteur(resp.getNomComplet());
        h.setDetails(withUploads
                ? docs.size() + " pièces justificatives transmises et prêtes pour vérification"
                : docs.size() + " pièces justificatives restent à fournir");
        h.setDateEvenement(Instant.now());
        historyRepository.save(h);

        return toDetailDto(dossierRepository.findDetailedByNumeroDossier(dossier.getNumeroDossier()).orElseThrow(), rawTrackingToken);
    }

    @Transactional(readOnly = true)
    public CabinetDossierDetailDto getDossierTracking(String numeroDossier, String trackingToken) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(numeroDossier.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable : " + numeroDossier));
        String authorizedToken = matchesTrackingToken(dossier, trackingToken) ? trackingToken : null;
        return toDetailDto(dossier, authorizedToken);
    }

    @Transactional
    public CabinetDossierDetailDto uploadOrReplaceDocument(
            String numeroDossier,
            String codeType,
            MultipartFile file,
            String trackingToken
    ) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(numeroDossier.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable : " + numeroDossier));
        requireValidTrackingToken(dossier, trackingToken);
        if (dossier.getStatut() == StatutDossierCabinet.APPROUVE
                || dossier.getStatut() == StatutDossierCabinet.REJETE
                || dossier.getStatut() == StatutDossierCabinet.SUSPENDU
                || dossier.getStatut() == StatutDossierCabinet.EN_VERIFICATION) {
            throw new BusinessException(
                    "UPLOAD_NOT_ALLOWED",
                    "Le dépôt de pièces n'est plus autorisé pour ce dossier."
            );
        }

        CabinetDocument doc = documentRepository.findByDossierIdOrderByIdAsc(dossier.getId()).stream()
                .filter(d -> d.getCodeType().equalsIgnoreCase(codeType))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Pièce justificative inconnue : " + codeType));
        boolean replacement = doc.getStorageKey() != null;

        DocumentUploadValidator.ValidatedUpload upload = uploadValidator.validate(file);
        DocumentStorage.StoredDocument stored = documentStorage.store(
                "cabinet-dossiers/" + dossier.getNumeroDossier(), upload.bytes(), upload.extension()
        );
        String previousKey = doc.getStorageKey();
        doc.setNomFichier(upload.filename());
        doc.setTailleLabel(upload.sizeLabel());
        doc.setStorageKey(stored.storageKey());
        doc.setContentType(stored.contentType());
        doc.setTailleOctets(stored.sizeBytes());
        doc.setStatut(StatutDocumentDossier.DEPOSE);
        doc.setCommentaire(null);
        documentRepository.save(doc);
        if (previousKey != null) {
            documentStorage.delete(previousKey);
        }

        List<CabinetDocument> allDocs = documentRepository.findByDossierIdOrderByIdAsc(dossier.getId());
        boolean allDeposed = allDocs.stream().allMatch(d -> d.getStatut() == StatutDocumentDossier.DEPOSE
                || d.getStatut() == StatutDocumentDossier.VALIDE);
        if (allDeposed && dossier.getStatut() != StatutDossierCabinet.SOUMIS) {
            dossier.setStatut(StatutDossierCabinet.SOUMIS);
            dossier.setMotifDecision(null);
            dossierRepository.save(dossier);
        }

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(dossier);
        h.setEvenement(replacement ? "Pièce remplacée" : "Pièce déposée");
        h.setAuteur(dossier.getPromoteurNom() != null ? dossier.getPromoteurNom() : "Promoteur");
        h.setDetails(doc.getLibelle() + " — " + upload.filename() + " (" + upload.sizeLabel() + ")");
        h.setDateEvenement(Instant.now());
        historyRepository.save(h);

        return toDetailDto(
                dossierRepository.findDetailedByNumeroDossier(dossier.getNumeroDossier()).orElseThrow(),
                trackingToken
        );
    }

    @Transactional(readOnly = true)
    public DownloadableFile downloadDocument(String numeroDossier, String codeType, String trackingToken) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(numeroDossier.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable : " + numeroDossier));
        requireValidTrackingToken(dossier, trackingToken);
        CabinetDocument doc = documentRepository.findByDossierIdOrderByIdAsc(dossier.getId()).stream()
                .filter(d -> d.getCodeType().equalsIgnoreCase(codeType))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Pièce justificative inconnue : " + codeType));
        return new DownloadableFile(
                documentStorage.load(doc.getStorageKey()),
                doc.getNomFichier() != null ? doc.getNomFichier() : codeType + ".pdf",
                doc.getContentType() != null ? doc.getContentType() : "application/octet-stream"
        );
    }

    private void requireValidTrackingToken(CabinetDossier dossier, String token) {
        if (!matchesTrackingToken(dossier, token)) {
            throw new ForbiddenException("Jeton de suivi invalide ou expiré. Veuillez réutiliser le lien fourni à l'inscription.");
        }
    }

    private boolean matchesTrackingToken(CabinetDossier dossier, String token) {
        if (token == null || token.isBlank() || dossier.getJetonSuiviHash() == null) return false;
        return MessageDigest.isEqual(
                hashToken(token).getBytes(StandardCharsets.UTF_8),
                dossier.getJetonSuiviHash().getBytes(StandardCharsets.UTF_8)
        );
    }

    private String hashToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponible", e);
        }
    }

    private String generateTrackingToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Transactional
    public CabinetDossierDetailDto activateCabinetAccount(CabinetActivationRequest req) {
        CabinetDossier dossier = dossierRepository.findDetailedByNumeroDossier(req.numeroDossier().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable."));
        if (dossier.getStatut() != StatutDossierCabinet.APPROUVE) {
            throw new BusinessException("DOSSIER_NOT_APPROVED", "La création du mot de passe est disponible uniquement après approbation du dossier.");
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
        dossier.getCabinet().setActif(true);
        cabinetRepository.save(dossier.getCabinet());
        return toDetailDto(dossier);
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
        return toDetailDto(d, null);
    }

    public CabinetDossierDetailDto toDetailDto(CabinetDossier d, String jetonSuivi) {
        Cabinet c = d.getCabinet();
        boolean passwordAccountActivated = d.getPromoteurEmail() != null
                && utilisateurRepository
                        .findByCabinetIdAndEmailIgnoreCase(c.getId(), d.getPromoteurEmail())
                        .map(user -> user.isActif() && !PENDING_PASSWORD_HASH.equals(user.getPasswordHash()))
                        .orElse(false);
        List<CabinetDocumentDto> docs = documentRepository.findByDossierIdOrderByIdAsc(d.getId()).stream()
                .map(doc -> new CabinetDocumentDto(
                        doc.getId(), doc.getCodeType(), doc.getLibelle(), doc.getDescription(),
                        doc.getNomFichier(), doc.getTailleLabel(), doc.getStatut(), doc.getCommentaire(),
                        doc.getStorageKey() != null
                )).toList();

        List<CabinetDossierHistoryDto> hist = historyRepository.findByDossierIdOrderByDateEvenementDesc(d.getId()).stream()
                .map(h -> new CabinetDossierHistoryDto(
                        h.getId(), h.getEvenement(), h.getAuteur(), h.getDetails(), h.getDateEvenement()
                )).toList();

        return new CabinetDossierDetailDto(
                d.getId(), c.getId(), c.getSlug(), c.getNom(), c.getTypeEtablissement(), c.getSpecialitePrincipale(),
                c.getAdresse(), c.getCommune(), c.getVille(), c.getTelephone(), c.getEmail(), c.getResponsableMedicoLegal(),
                d.getNumeroDossier(), d.getStatut(), d.getTypePromoteur(), d.getRaisonSociale(), d.getFormeJuridique(),
                d.getNumeroRccm(), d.getNumeroDfe(), d.getRepresentantLegal(), d.getPromoteurNom(), d.getPromoteurTelephone(),
                d.getPromoteurEmail(), d.getPromoteurCni(), passwordAccountActivated, d.getMotifDecision(), d.getVerifiePar(),
                d.getDateSoumission(), d.getDateDecision(), docs, hist, jetonSuivi
        );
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
                new DocumentUploadItem("ARRETE_OUVERTURE", "Autorisation d'exercice & ouverture", "Délivrée par le Ministère de la Santé.", null, null),
                new DocumentUploadItem("ORDRE_CNI", "CNI & Inscription à l'Ordre des Médecins", "Pièce d'identité et inscription ordinale.", null, null)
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
        int rand = ThreadLocalRandom.current().nextInt(1000, 9999);
        String candidate = "MC-CI-2026-" + rand;
        while (dossierRepository.findByNumeroDossierIgnoreCase(candidate).isPresent()) {
            candidate = "MC-CI-2026-" + ThreadLocalRandom.current().nextInt(1000, 9999);
        }
        return candidate;
    }
}
