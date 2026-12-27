package ci.moncabinet.modules.superadmin.service;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.agenda.repository.PraticienRepository;
import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.auth.repository.UtilisateurRepository;
import ci.moncabinet.modules.medical.repository.ConsultationRepository;
import ci.moncabinet.modules.patient.repository.PatientRepository;
import ci.moncabinet.modules.superadmin.domain.*;
import ci.moncabinet.modules.superadmin.dto.SuperAdminDtos.*;
import ci.moncabinet.modules.superadmin.repository.PlatformPaymentRepository;
import ci.moncabinet.modules.superadmin.repository.SupportTicketRepository;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.CabinetDossierDetailDto;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.ReviewDocumentRequest;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.tenant.service.OnboardingDocumentStorageService;
import ci.moncabinet.modules.tenant.service.OnboardingService;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
public class SuperAdminService {

    private final CabinetRepository cabinetRepository;
    private final AbonnementRepository abonnementRepository;
    private final SubscriptionPlanRepository planRepository;
    private final CabinetDossierRepository dossierRepository;
    private final CabinetDocumentRepository documentRepository;
    private final CabinetDossierHistoryRepository historyRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PraticienRepository praticienRepository;
    private final PatientRepository patientRepository;
    private final ConsultationRepository consultationRepository;
    private final SupportTicketRepository ticketRepository;
    private final PlatformPaymentRepository paymentRepository;
    private final OnboardingService onboardingService;
    private final OnboardingDocumentStorageService documentStorageService;

    public SuperAdminService(
            CabinetRepository cabinetRepository,
            AbonnementRepository abonnementRepository,
            SubscriptionPlanRepository planRepository,
            CabinetDossierRepository dossierRepository,
            CabinetDocumentRepository documentRepository,
            CabinetDossierHistoryRepository historyRepository,
            UtilisateurRepository utilisateurRepository,
            PraticienRepository praticienRepository,
            PatientRepository patientRepository,
            ConsultationRepository consultationRepository,
            SupportTicketRepository ticketRepository,
            PlatformPaymentRepository paymentRepository,
            OnboardingService onboardingService,
            OnboardingDocumentStorageService documentStorageService
    ) {
        this.cabinetRepository = cabinetRepository;
        this.abonnementRepository = abonnementRepository;
        this.planRepository = planRepository;
        this.dossierRepository = dossierRepository;
        this.documentRepository = documentRepository;
        this.historyRepository = historyRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.praticienRepository = praticienRepository;
        this.patientRepository = patientRepository;
        this.consultationRepository = consultationRepository;
        this.ticketRepository = ticketRepository;
        this.paymentRepository = paymentRepository;
        this.onboardingService = onboardingService;
        this.documentStorageService = documentStorageService;
    }

    @Transactional(readOnly = true)
    public SuperAdminDashboardDto getDashboard() {
        List<Cabinet> allCabinets = cabinetRepository.findAll();
        long actifs = allCabinets.stream().filter(Cabinet::isActif).count();
        long pending = dossierRepository.countByStatut(StatutDossierCabinet.SOUMIS)
                + dossierRepository.countByStatut(StatutDossierCabinet.EN_VERIFICATION)
                + dossierRepository.countByStatut(StatutDossierCabinet.COMPLEMENT_DEMANDE)
                + dossierRepository.countByStatut(StatutDossierCabinet.DOCUMENTS_MANQUANTS);
        long rev = paymentRepository.findAllByOrderByDateTransactionDesc().stream()
                .filter(p -> p.getStatut() == StatutPlatformPayment.VALIDE)
                .mapToLong(PlatformPayment::getMontantFcfa)
                .sum();
        long tickets = ticketRepository.countByStatutNot(StatutTicket.RESOLU);

        List<CabinetDossierDetailDto> recent = dossierRepository.findAllByOrderByDateSoumissionDesc().stream()
                .limit(5)
                .map(onboardingService::toDetailDto)
                .toList();

        List<CityCountDto> byCity = computeCityCounts(allCabinets);
        return new SuperAdminDashboardDto(actifs, pending, rev, tickets, utilisateurRepository.count(), recent, byCity);
    }

    @Transactional(readOnly = true)
    public List<EstablishmentRowDto> listEstablishments() {
        return cabinetRepository.findAll().stream()
                .map(c -> {
                    Abonnement abo = abonnementRepository.findByCabinetId(c.getId()).orElse(null);
                    CabinetDossier dossier = dossierRepository.findByCabinetId(c.getId()).orElse(null);
                    long prats = praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(c.getId()).size();
                    long pats = patientRepository.findByCabinetIdOrderByNomAscPrenomAsc(c.getId()).size();
                    return new EstablishmentRowDto(
                            c.getId(), c.getSlug(), c.getNom(), c.getTypeEtablissement(), c.getSpecialitePrincipale(),
                            c.getVille(), c.getCommune(), c.getTelephone(), c.getEmail(), c.isActif(),
                            abo != null ? abo.getPlanNom() : "Cabinet Essentiel",
                            abo != null ? abo.getStatut() : StatutAbonnement.ESSAI,
                            abo != null ? abo.getDateEcheance() : LocalDate.now().plusDays(30),
                            prats, pats,
                            dossier != null ? dossier.getNumeroDossier() : null,
                            dossier != null ? dossier.getStatut() : StatutDossierCabinet.APPROUVE
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public CabinetDossierDetailDto getEstablishmentDossier(Long cabinetId) {
        CabinetDossier dossier = dossierRepository.findByCabinetId(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dossier administratif introuvable pour cet établissement."));
        return onboardingService.toDetailDto(dossier);
    }

    @Transactional(readOnly = true)
    public MapProfileSettingsDto getMapProfileSettings(Long cabinetId) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Établissement introuvable."));
        CabinetDossier dossier = dossierRepository.findByCabinetId(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dossier administratif introuvable pour cet établissement."));
        return toMapProfileSettings(cabinet, dossier);
    }

    @Transactional
    public MapProfileSettingsDto updateMapProfile(Long cabinetId, UpdateMapProfileRequest request) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Établissement introuvable."));
        CabinetDossier dossier = dossierRepository.findByCabinetId(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dossier administratif introuvable pour cet établissement."));

        if ((request.latitude() == null) != (request.longitude() == null)) {
            throw new BusinessException("COORDINATES_INCOMPLETE", "La latitude et la longitude doivent être renseignées ensemble.");
        }
        if (Boolean.TRUE.equals(request.profilPublie())
                && (dossier.getStatut() != StatutDossierCabinet.APPROUVE || !cabinet.isActif())) {
            throw new BusinessException(
                    "ESTABLISHMENT_NOT_APPROVED",
                    "Seul un établissement actif dont le dossier est approuvé peut être publié."
            );
        }
        if (Boolean.TRUE.equals(request.profilPublie())
                && (request.latitude() == null || request.longitude() == null)) {
            throw new BusinessException("COORDINATES_REQUIRED", "Validez une position avant de publier le profil sur la carte.");
        }
        if (Boolean.TRUE.equals(request.profilPublie())
                && !Boolean.TRUE.equals(request.coordonneesValidees())) {
            throw new BusinessException("COORDINATES_NOT_VALIDATED", "La position doit être vérifiée avant publication.");
        }
        if (Boolean.TRUE.equals(request.coordonneesValidees())
                && (request.latitude() == null || request.longitude() == null)) {
            throw new BusinessException("COORDINATES_REQUIRED", "Une position doit être renseignée avant sa validation.");
        }

        cabinet.setLatitude(request.latitude());
        cabinet.setLongitude(request.longitude());
        cabinet.setCoordonneesValidees(Boolean.TRUE.equals(request.coordonneesValidees()));
        cabinet.setProfilPublie(
                Boolean.TRUE.equals(request.profilPublie()) && cabinet.isCoordonneesValidees()
        );
        cabinetRepository.save(cabinet);
        return toMapProfileSettings(cabinet, dossier);
    }

    private MapProfileSettingsDto toMapProfileSettings(Cabinet cabinet, CabinetDossier dossier) {
        return new MapProfileSettingsDto(
                cabinet.getId(),
                cabinet.getLatitude(),
                cabinet.getLongitude(),
                cabinet.isCoordonneesValidees(),
                cabinet.isProfilPublie(),
                cabinet.isActif(),
                dossier.getStatut()
        );
    }

    @Transactional(readOnly = true)
    public VerificationOverviewDto getVerifications(StatutDossierCabinet statut) {
        List<CabinetDossier> all = dossierRepository.findAllByOrderByDateSoumissionDesc();
        long soumis = all.stream().filter(d -> d.getStatut() == StatutDossierCabinet.SOUMIS).count();
        long enVerif = all.stream().filter(d -> d.getStatut() == StatutDossierCabinet.EN_VERIFICATION).count();
        long manquants = all.stream().filter(d -> d.getStatut() == StatutDossierCabinet.DOCUMENTS_MANQUANTS
                || d.getStatut() == StatutDossierCabinet.COMPLEMENT_DEMANDE).count();
        long approuves = all.stream().filter(d -> d.getStatut() == StatutDossierCabinet.APPROUVE).count();
        long rejetes = all.stream().filter(d -> d.getStatut() == StatutDossierCabinet.REJETE
                || d.getStatut() == StatutDossierCabinet.SUSPENDU).count();

        List<CabinetDossierDetailDto> filtered = all.stream()
                .filter(d -> statut == null || d.getStatut() == statut)
                .map(onboardingService::toDetailDto)
                .toList();

        return new VerificationOverviewDto(
                new VerificationKpisDto(all.size(), soumis, enVerif, manquants, approuves, rejetes),
                filtered
        );
    }

    @Transactional
    public CabinetDossierDetailDto decideVerification(AuthenticatedUser admin, Long dossierId, VerificationDecisionRequest req) {
        CabinetDossier dossier = dossierRepository.findById(dossierId)
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable."));

        if (req.statut() == StatutDossierCabinet.APPROUVE
                && documentRepository.findByDossierIdOrderByIdAsc(dossierId).stream()
                .anyMatch(document -> document.getStatut() != StatutDocumentDossier.VALIDE)) {
            throw new BusinessException(
                    "DOCUMENTS_INCOMPLETE",
                    "Le dossier ne peut pas être approuvé tant que les pièces justificatives ne sont pas validées.",
                    HttpStatus.CONFLICT
            );
        }

        if (req.statut() != StatutDossierCabinet.APPROUVE
                && req.statut() != StatutDossierCabinet.EN_VERIFICATION
                && (req.motif() == null || req.motif().isBlank())) {
            throw new BusinessException("REASON_REQUIRED", "Veuillez saisir un motif avant de confirmer cette décision.");
        }

        dossier.setStatut(req.statut());
        dossier.setMotifDecision(req.motif());
        dossier.setVerifiePar(admin.getFullName());
        dossier.setDateDecision(Instant.now());
        dossierRepository.save(dossier);

        Cabinet cabinet = dossier.getCabinet();
        if (req.statut() != StatutDossierCabinet.APPROUVE) {
            cabinet.setProfilPublie(false);
        }
        if (req.statut() == StatutDossierCabinet.APPROUVE) {
            // The responsible account remains inactive until it creates its password.
            if (dossier.getActivationToken() == null || dossier.getActivationToken().isBlank()) {
                dossier.setActivationToken(OnboardingService.generateActivationToken());
                dossierRepository.save(dossier);
            }
            for (CabinetDocument doc : documentRepository.findByDossierIdOrderByIdAsc(dossier.getId())) {
                doc.setStatut(StatutDocumentDossier.VALIDE);
                documentRepository.save(doc);
            }
        } else if (req.statut() == StatutDossierCabinet.SUSPENDU || req.statut() == StatutDossierCabinet.REJETE) {
            cabinet.setActif(false);
        } else if (req.statut() == StatutDossierCabinet.COMPLEMENT_DEMANDE || req.statut() == StatutDossierCabinet.DOCUMENTS_MANQUANTS) {
            List<CabinetDocument> docs = documentRepository.findByDossierIdOrderByIdAsc(dossier.getId());
            if (!docs.isEmpty()) {
                CabinetDocument last = docs.get(docs.size() - 1);
                last.setStatut(StatutDocumentDossier.A_REMPLACER);
                last.setCommentaire(req.motif());
                documentRepository.save(last);
            }
        }
        cabinetRepository.save(cabinet);

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(dossier);
        h.setEvenement("Décision : " + req.statut().name());
        h.setAuteur(admin.getFullName());
        h.setDetails(req.motif() != null && !req.motif().isBlank() ? req.motif() : "Validation administrative confirmée");
        h.setDateEvenement(Instant.now());
        historyRepository.save(h);

        return onboardingService.toDetailDto(dossier);
    }

    @Transactional
    public CabinetDossierDetailDto reviewDocument(
            AuthenticatedUser admin,
            Long dossierId,
            Long docId,
            ReviewDocumentRequest req
    ) {
        CabinetDossier dossier = dossierRepository.findById(dossierId)
                .orElseThrow(() -> new ResourceNotFoundException("Dossier introuvable."));
        CabinetDocument doc = documentRepository.findById(docId)
                .filter(d -> d.getDossier().getId().equals(dossierId))
                .orElseThrow(() -> new ResourceNotFoundException("Pièce justificative introuvable."));

        if (req.statut() != StatutDocumentDossier.VALIDE && req.statut() != StatutDocumentDossier.A_REMPLACER) {
            throw new BusinessException("INVALID_DOCUMENT_STATUS", "Le statut doit être VALIDE ou A_REMPLACER.");
        }
        if (req.statut() == StatutDocumentDossier.VALIDE
                && (doc.getStoragePath() == null || doc.getStoragePath().isBlank())) {
            throw new BusinessException("FILE_MISSING", "Impossible de valider une pièce sans fichier déposé.");
        }

        doc.setStatut(req.statut());
        doc.setCommentaire(req.commentaire() != null && !req.commentaire().isBlank() ? req.commentaire().trim() : null);
        documentRepository.save(doc);

        if (req.statut() == StatutDocumentDossier.A_REMPLACER
                && dossier.getStatut() != StatutDossierCabinet.APPROUVE
                && dossier.getStatut() != StatutDossierCabinet.REJETE) {
            dossier.setStatut(StatutDossierCabinet.COMPLEMENT_DEMANDE);
            dossierRepository.save(dossier);
        }

        CabinetDossierHistory h = new CabinetDossierHistory();
        h.setDossier(dossier);
        h.setEvenement((req.statut() == StatutDocumentDossier.VALIDE ? "Pièce validée : " : "Pièce à remplacer : ") + doc.getLibelle());
        h.setAuteur(admin.getFullName());
        h.setDetails(doc.getCommentaire() != null ? doc.getCommentaire() : doc.getNomFichier());
        h.setDateEvenement(Instant.now());
        historyRepository.save(h);

        return onboardingService.toDetailDto(dossier);
    }

    @Transactional(readOnly = true)
    public DownloadedDocument loadDocument(Long dossierId, Long docId) {
        CabinetDocument doc = documentRepository.findById(docId)
                .filter(d -> d.getDossier().getId().equals(dossierId))
                .orElseThrow(() -> new ResourceNotFoundException("Pièce justificative introuvable."));
        Resource resource = documentStorageService.loadAsResource(doc.getStoragePath());
        String filename = doc.getNomFichier() != null && !doc.getNomFichier().isBlank()
                ? doc.getNomFichier()
                : "document-" + doc.getId();
        String contentType = doc.getContentType() != null && !doc.getContentType().isBlank()
                ? doc.getContentType()
                : "application/octet-stream";
        return new DownloadedDocument(resource, filename, contentType);
    }

    public record DownloadedDocument(Resource resource, String filename, String contentType) {}

    @Transactional(readOnly = true)
    public List<PlatformUserDto> listPlatformUsers() {
        return utilisateurRepository.findAllWithCabinetOrderByNom().stream()
                .map(u -> new PlatformUserDto(
                        u.getId(), u.getNomComplet(), u.getEmail(), u.getTelephone(), u.getRoles(),
                        u.getCabinet() != null ? u.getCabinet().getId() : null,
                        u.getCabinet() != null ? u.getCabinet().getNom() : "MonCabinet Plateforme",
                        u.isActif()
                ))
                .toList();
    }

    @Transactional
    public PlatformUserDto toggleUserActive(Long userId) {
        Utilisateur u = utilisateurRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        u.setActif(!u.isActif());
        utilisateurRepository.save(u);
        return new PlatformUserDto(
                u.getId(), u.getNomComplet(), u.getEmail(), u.getTelephone(), u.getRoles(),
                u.getCabinet() != null ? u.getCabinet().getId() : null,
                u.getCabinet() != null ? u.getCabinet().getNom() : "MonCabinet Plateforme",
                u.isActif()
        );
    }

    @Transactional(readOnly = true)
    public List<SubscriptionPlanDto> listPlans() {
        List<Abonnement> abos = abonnementRepository.findAll();
        return planRepository.findByActifTrueOrderByTarifMensuelFcfaAsc().stream()
                .map(p -> {
                    long count = abos.stream().filter(a -> p.getCode().equalsIgnoreCase(a.getPlanCode())).count();
                    return new SubscriptionPlanDto(
                            p.getId(), p.getCode(), p.getNom(), p.getTarifMensuelFcfa(),
                            p.getTarifAnnuelFcfa(), p.getMaxPraticiens(), p.getDescription(),
                            p.getBadgeLabel(), count
                    );
                })
                .toList();
    }

    @Transactional
    public SubscriptionPlanDto updatePlan(Long id, UpdatePlanRequest req) {
        SubscriptionPlan p = planRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable."));
        p.setNom(req.nom().trim());
        p.setTarifMensuelFcfa(req.tarifMensuelFcfa());
        p.setTarifAnnuelFcfa(req.tarifAnnuelFcfa());
        p.setMaxPraticiens(req.maxPraticiens());
        p.setDescription(req.description().trim());
        planRepository.save(p);
        long count = abonnementRepository.findAll().stream().filter(a -> p.getCode().equalsIgnoreCase(a.getPlanCode())).count();
        return new SubscriptionPlanDto(
                p.getId(), p.getCode(), p.getNom(), p.getTarifMensuelFcfa(),
                p.getTarifAnnuelFcfa(), p.getMaxPraticiens(), p.getDescription(), p.getBadgeLabel(), count
        );
    }

    @Transactional(readOnly = true)
    public List<PlatformPaymentDto> listPlatformPayments() {
        return paymentRepository.findAllByOrderByDateTransactionDesc().stream()
                .map(p -> new PlatformPaymentDto(
                        p.getId(), p.getReference(), p.getCabinet().getId(), p.getEtablissementNom(),
                        p.getPlanNom(), p.getMoyenPaiement(), p.getMontantFcfa(), p.getStatut(), p.getDateTransaction()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public PlatformStatsDto getStats() {
        List<Cabinet> cabinets = cabinetRepository.findAll();
        long totalConsults = consultationRepository.count();
        long totalPatients = patientRepository.count();
        List<MonthlyTrendDto> trends = List.of(
                new MonthlyTrendDto("Juil.", Math.max(12, totalConsults), 2, 1800000L),
                new MonthlyTrendDto("Août", Math.max(18, totalConsults + 5), 3, 2350000L),
                new MonthlyTrendDto("Sept.", Math.max(24, totalConsults + 11), 4, 3100000L),
                new MonthlyTrendDto("Oct.", Math.max(31, totalConsults + 16), 5, 4250000L),
                new MonthlyTrendDto("Nov.", Math.max(38, totalConsults + 22), 6, 5400000L),
                new MonthlyTrendDto("Déc.", Math.max(45, totalConsults + 28), cabinets.size(), 6420000L)
        );
        return new PlatformStatsDto(totalConsults, totalPatients, cabinets.size(), computeCityCounts(cabinets), trends);
    }

    @Transactional(readOnly = true)
    public List<SupportTicketDto> listTickets() {
        return ticketRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toTicketDto)
                .toList();
    }

    @Transactional
    public SupportTicketDto resolveTicket(Long ticketId, ResolveTicketRequest req) {
        SupportTicket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket introuvable."));
        t.setStatut(StatutTicket.RESOLU);
        t.setReponseAdmin(req != null && req.reponseAdmin() != null ? req.reponseAdmin() : "Demande traitée par l'équipe support MonCabinet.");
        t.setResolvedAt(Instant.now());
        ticketRepository.save(t);
        return toTicketDto(t);
    }

    @Transactional
    public SupportTicketDto createPublicContactTicket(CreatePublicContactRequest req) {
        SupportTicket t = new SupportTicket();
        t.setReference("SUP-" + ThreadLocalRandom.current().nextInt(400, 999));
        t.setEtablissementNom(req.nom().trim());
        t.setSujet("Demande d'information — " + req.nom().trim());
        t.setMessage(req.message().trim());
        t.setDemandeurEmail(req.email().trim());
        t.setPriorite(PrioriteTicket.NORMALE);
        t.setStatut(StatutTicket.OUVERT);
        return toTicketDto(ticketRepository.save(t));
    }

    private SupportTicketDto toTicketDto(SupportTicket t) {
        return new SupportTicketDto(
                t.getId(), t.getReference(), t.getCabinet() != null ? t.getCabinet().getId() : null,
                t.getEtablissementNom(), t.getSujet(), t.getMessage(), t.getPriorite(), t.getStatut(),
                t.getDemandeurEmail(), t.getReponseAdmin(), t.getCreatedAt(), t.getResolvedAt()
        );
    }

    private List<CityCountDto> computeCityCounts(List<Cabinet> cabinets) {
        Map<String, Long> map = cabinets.stream()
                .collect(Collectors.groupingBy(c -> c.getVille() != null ? c.getVille() : "Abidjan", Collectors.counting()));
        return map.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(e -> new CityCountDto(e.getKey(), e.getValue()))
                .toList();
    }
}
