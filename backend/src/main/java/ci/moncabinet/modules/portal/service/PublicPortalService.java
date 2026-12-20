package ci.moncabinet.modules.portal.service;
import ci.moncabinet.modules.agenda.service.RendezVousService;
import ci.moncabinet.modules.portal.dto.PublicDtos;

import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.agenda.domain.SourceReservation;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.portal.dto.PublicDtos.*;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.modules.notification.service.SmsService;
import ci.moncabinet.modules.portal.domain.ContactRequest;
import ci.moncabinet.modules.portal.domain.NewsletterSubscription;
import ci.moncabinet.modules.portal.repository.ContactRequestRepository;
import ci.moncabinet.modules.portal.repository.NewsletterSubscriptionRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class PublicPortalService {

    private final CabinetRepository cabinetRepository;
    private final PraticienRepository praticienRepository;
    private final MotifConsultationRepository motifRepository;
    private final TarifActeRepository tarifActeRepository;
    private final CreneauRepository creneauRepository;
    private final PatientRepository patientRepository;
    private final RendezVousRepository rendezVousRepository;
    private final RendezVousService rendezVousService;
    private final SmsService smsService;
    private final ContactRequestRepository contactRequestRepository;
    private final NewsletterSubscriptionRepository newsletterSubscriptionRepository;

    public PublicPortalService(
            CabinetRepository cabinetRepository,
            PraticienRepository praticienRepository,
            MotifConsultationRepository motifRepository,
            TarifActeRepository tarifActeRepository,
            CreneauRepository creneauRepository,
            PatientRepository patientRepository,
            RendezVousRepository rendezVousRepository,
            RendezVousService rendezVousService,
            SmsService smsService,
            ContactRequestRepository contactRequestRepository,
            NewsletterSubscriptionRepository newsletterSubscriptionRepository
    ) {
        this.cabinetRepository = cabinetRepository;
        this.praticienRepository = praticienRepository;
        this.motifRepository = motifRepository;
        this.tarifActeRepository = tarifActeRepository;
        this.creneauRepository = creneauRepository;
        this.patientRepository = patientRepository;
        this.rendezVousRepository = rendezVousRepository;
        this.rendezVousService = rendezVousService;
        this.smsService = smsService;
        this.contactRequestRepository = contactRequestRepository;
        this.newsletterSubscriptionRepository = newsletterSubscriptionRepository;
    }

    @Transactional(readOnly = true)
    public List<CabinetSummaryDto> listActiveCabinets() {
        return cabinetRepository.findByActifTrueOrderByNomAsc().stream()
                .map(c -> toSummary(c, praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(c.getId()).size()))
                .toList();
    }

    @Transactional(readOnly = true)
    public PublicDiscoveryDto getDiscoveryCatalog() {
        List<Cabinet> cabinets = cabinetRepository.findByActifTrueOrderByNomAsc();
        if (cabinets.isEmpty()) {
            return new PublicDiscoveryDto(List.of(), List.of(), List.of(), List.of(), List.of());
        }

        LocalDate start = LocalDate.now();
        LocalDate end = start.plusDays(14);
        List<Long> cabinetIds = cabinets.stream().map(Cabinet::getId).toList();
        List<Praticien> allPraticiens = praticienRepository.findByCabinetIdInAndActifTrueOrderByNomAscPrenomAsc(cabinetIds);

        Map<Long, List<Praticien>> praticiensByCabinet = new HashMap<>();
        for (Praticien p : allPraticiens) {
            praticiensByCabinet.computeIfAbsent(p.getCabinet().getId(), k -> new java.util.ArrayList<>()).add(p);
        }

        Set<String> specialitesSet = new LinkedHashSet<>();
        Set<String> communesSet = new LinkedHashSet<>();
        Set<String> typesSet = new LinkedHashSet<>();

        List<PublicDiscoveryCabinetDto> cabinetDtos = new java.util.ArrayList<>();
        List<PublicDiscoveryDoctorDto> doctorDtos = new java.util.ArrayList<>();

        for (Cabinet c : cabinets) {
            List<Praticien> cabPrats = praticiensByCabinet.getOrDefault(c.getId(), List.of());
            Set<String> cabSpecs = new LinkedHashSet<>();
            if (c.getSpecialitePrincipale() != null && !c.getSpecialitePrincipale().isBlank()) {
                cabSpecs.add(c.getSpecialitePrincipale());
            }
            for (Praticien p : cabPrats) {
                cabSpecs.add(p.getSpecialite());
                specialitesSet.add(p.getSpecialite());
            }
            if (c.getCommune() != null && !c.getCommune().isBlank()) {
                communesSet.add(c.getCommune());
            }
            if (c.getTypeEtablissement() != null && !c.getTypeEtablissement().isBlank()) {
                typesSet.add(c.getTypeEtablissement());
            }

            PublicDiscoveryCabinetDto cabDto = toDiscoveryCabinet(c, cabPrats.size(), List.copyOf(cabSpecs));
            cabinetDtos.add(cabDto);

            List<CreneauPublicDto> cabSlots = getAvailableSlots(c.getSlug(), null, start, end);
            Map<Long, List<CreneauPublicDto>> slotsByPraticien = new HashMap<>();
            for (CreneauPublicDto s : cabSlots) {
                if (s.placesRestantes() > 0 && s.statut() == StatutCreneau.OUVERT) {
                    slotsByPraticien.computeIfAbsent(s.praticienId(), k -> new java.util.ArrayList<>()).add(s);
                }
            }

            for (Praticien p : cabPrats) {
                List<CreneauPublicDto> nextSlots = slotsByPraticien.getOrDefault(p.getId(), List.of())
                        .stream()
                        .limit(6)
                        .toList();
                doctorDtos.add(toDiscoveryDoctor(p, c, nextSlots));
            }
        }

        return new PublicDiscoveryDto(
                cabinetDtos,
                doctorDtos,
                List.copyOf(specialitesSet),
                List.copyOf(communesSet),
                List.copyOf(typesSet)
        );
    }

    @Transactional(readOnly = true)
    public PublicDoctorDetailDto getPublicDoctorDetail(Long praticienId) {
        Praticien praticien = praticienRepository.findById(praticienId)
                .filter(p -> p.isActif() && p.getCabinet() != null && p.getCabinet().isActif())
                .orElseThrow(() -> new ResourceNotFoundException("Praticien introuvable."));

        Cabinet cabinet = praticien.getCabinet();
        List<Praticien> cabPrats = praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(cabinet.getId());
        Set<String> cabSpecs = new LinkedHashSet<>();
        if (cabinet.getSpecialitePrincipale() != null && !cabinet.getSpecialitePrincipale().isBlank()) {
            cabSpecs.add(cabinet.getSpecialitePrincipale());
        }
        cabPrats.forEach(p -> cabSpecs.add(p.getSpecialite()));

        List<CreneauPublicDto> slots = getAvailableSlots(cabinet.getSlug(), praticien.getId(), LocalDate.now(), LocalDate.now().plusDays(14))
                .stream()
                .filter(s -> s.placesRestantes() > 0 && s.statut() == StatutCreneau.OUVERT)
                .toList();

        List<MotifPublicDto> motifs = motifRepository.findByCabinetIdAndActifTrueOrderByLibelleAsc(cabinet.getId())
                .stream()
                .map(m -> new MotifPublicDto(m.getId(), m.getLibelle(), m.getDureeMinutes(), m.getTarifFcfa()))
                .toList();

        List<TarifPublicDto> tarifs = tarifActeRepository.findByCabinetIdAndActifTrueOrderByLibelleAsc(cabinet.getId())
                .stream()
                .map(t -> new TarifPublicDto(t.getId(), t.getCode(), t.getLibelle(), t.getTarifFcfa()))
                .toList();

        return new PublicDoctorDetailDto(
                toDiscoveryDoctor(praticien, cabinet, slots.stream().limit(6).toList()),
                toDiscoveryCabinet(cabinet, cabPrats.size(), List.copyOf(cabSpecs)),
                motifs,
                tarifs,
                slots
        );
    }

    private PublicDiscoveryCabinetDto toDiscoveryCabinet(Cabinet c, int nbPraticiens, List<String> specialites) {
        return new PublicDiscoveryCabinetDto(
                c.getId(),
                c.getSlug(),
                c.getNom(),
                c.getSlogan(),
                c.getTypeEtablissement(),
                c.getSpecialitePrincipale(),
                c.getAdresse(),
                c.getCommune(),
                c.getVille(),
                c.getTelephone(),
                c.getEmail(),
                c.getHoraires(),
                c.getLogoUrl(),
                c.getLatitude(),
                c.getLongitude(),
                nbPraticiens,
                specialites
        );
    }

    private PublicDiscoveryDoctorDto toDiscoveryDoctor(Praticien p, Cabinet c, List<CreneauPublicDto> nextSlots) {
        return new PublicDiscoveryDoctorDto(
                p.getId(),
                p.getNom(),
                p.getPrenom(),
                p.getNomComplet(),
                p.getSpecialite(),
                p.getBio(),
                p.getNumeroOrdre(),
                p.getTarifConsultationFcfa(),
                p.getCouleurAgenda(),
                c.getId(),
                c.getSlug(),
                c.getNom(),
                c.getTypeEtablissement(),
                c.getAdresse(),
                c.getCommune(),
                c.getVille(),
                nextSlots
        );
    }

    @Transactional(readOnly = true)
    public List<PublicEstablishmentMapDto> listPublishedAbidjanEstablishments() {
        List<Cabinet> cabinets = cabinetRepository.findPublishedAbidjanMapEntries(StatutDossierCabinet.APPROUVE);
        Map<Long, Set<String>> practitionerSpecialties = new HashMap<>();
        if (!cabinets.isEmpty()) {
            List<Long> cabinetIds = cabinets.stream().map(Cabinet::getId).toList();
            for (Praticien praticien : praticienRepository.findByCabinetIdInAndActifTrueOrderByNomAscPrenomAsc(cabinetIds)) {
                practitionerSpecialties
                        .computeIfAbsent(praticien.getCabinet().getId(), ignored -> new LinkedHashSet<>())
                        .add(praticien.getSpecialite());
            }
        }

        return cabinets.stream()
                .map(c -> {
                    Set<String> specialties = new LinkedHashSet<>();
                    specialties.add(c.getSpecialitePrincipale());
                    specialties.addAll(practitionerSpecialties.getOrDefault(c.getId(), Set.of()));
                    return new PublicEstablishmentMapDto(
                        c.getId(),
                        c.getSlug(),
                        c.getNom(),
                        c.getSlogan(),
                        c.getTypeEtablissement(),
                        c.getAdresse(),
                        c.getCommune(),
                        c.getLatitude(),
                        c.getLongitude(),
                        c.getLogoUrl(),
                        c.getSpecialitePrincipale(),
                        List.copyOf(specialties)
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public CabinetPortalDto getCabinetPortal(String slug) {
        Cabinet cabinet = cabinetRepository.findBySlugAndActifTrue(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));

        List<PraticienPublicDto> praticiens = praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(cabinet.getId())
                .stream()
                .map(p -> new PraticienPublicDto(
                        p.getId(), p.getNom(), p.getPrenom(), p.getNomComplet(),
                        p.getSpecialite(), p.getBio(), p.getNumeroOrdre(),
                        p.getTarifConsultationFcfa(), p.getCouleurAgenda()
                ))
                .toList();

        List<MotifPublicDto> motifs = motifRepository.findByCabinetIdAndActifTrueOrderByLibelleAsc(cabinet.getId())
                .stream()
                .map(m -> new MotifPublicDto(m.getId(), m.getLibelle(), m.getDureeMinutes(), m.getTarifFcfa()))
                .toList();

        List<TarifPublicDto> tarifs = tarifActeRepository.findByCabinetIdAndActifTrueOrderByLibelleAsc(cabinet.getId())
                .stream()
                .map(t -> new TarifPublicDto(t.getId(), t.getCode(), t.getLibelle(), t.getTarifFcfa()))
                .toList();

        return new CabinetPortalDto(toSummary(cabinet, praticiens.size()), praticiens, motifs, tarifs);
    }

    @Transactional(readOnly = true)
    public List<CreneauPublicDto> getAvailableSlots(String slug, Long praticienId, LocalDate from, LocalDate to) {
        Cabinet cabinet = cabinetRepository.findBySlugAndActifTrue(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        LocalDate start = from != null ? from : LocalDate.now();
        LocalDate end = to != null ? to : start.plusDays(14);

        List<Creneau> creneaux = praticienId != null
                ? creneauRepository.findByCabinetIdAndPraticienIdAndDateCreneauBetweenOrderByDateCreneauAscHeureDebutAsc(cabinet.getId(), praticienId, start, end)
                : creneauRepository.findByCabinetIdAndDateCreneauBetweenOrderByDateCreneauAscHeureDebutAsc(cabinet.getId(), start, end);

        return creneaux.stream()
                .filter(c -> c.getStatut() != StatutCreneau.FERME)
                .map(c -> {
                    long reserved = rendezVousRepository.countByCreneauIdAndStatutNot(c.getId(), StatutRendezVous.ANNULE);
                    long remaining = Math.max(0L, c.getQuota() - reserved);
                    return new CreneauPublicDto(
                            c.getId(),
                            c.getPraticien().getId(),
                            c.getPraticien().getNomComplet(),
                            c.getDateCreneau(),
                            c.getHeureDebut(),
                            c.getHeureFin(),
                            c.getQuota(),
                            reserved,
                            remaining,
                            remaining == 0 ? StatutCreneau.COMPLET : c.getStatut()
                    );
                })
                .toList();
    }

    @Transactional
    public PublicBookingConfirmationDto confirmPublicBooking(
            String slug,
            PublicBookingRequest request,
            AuthenticatedUser currentUser
    ) {
        Cabinet cabinet = cabinetRepository.findBySlugAndActifTrue(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));

        if (!currentUser.hasRole(Role.PATIENT)
                || currentUser.getPatientId() == null
                || !cabinet.getId().equals(currentUser.getCabinetId())) {
            throw new ForbiddenException("PATIENT_CABINET_MISMATCH", "Connectez-vous à l'espace patient de cet établissement.");
        }

        Patient patient = patientRepository.findById(currentUser.getPatientId())
                .filter(existing -> cabinet.getId().equals(existing.getCabinet().getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Dossier patient introuvable dans cet établissement."));

        RendezVous saved = rendezVousService.bookSlotTransactionally(
                cabinet.getId(),
                patient,
                request.creneauId(),
                request.motifId(),
                request.motifLibelle(),
                SourceReservation.EN_LIGNE,
                request.notes()
        );

        SmsLog smsLog = smsService.sendAppointmentConfirmation(saved);
        String smsInfo = smsLog.getErreurMessage() != null
                ? smsLog.getErreurMessage()
                : "SMS de confirmation envoyé.";

        return new PublicBookingConfirmationDto(
                saved.getId(),
                "RDV-" + saved.getId(),
                cabinet.getNom(),
                cabinet.getAdresse() + ", " + cabinet.getCommune(),
                cabinet.getTelephone(),
                saved.getPraticien().getNomComplet(),
                saved.getPraticien().getSpecialite(),
                saved.getDateRdv(),
                saved.getHeureDebut(),
                saved.getHeureFin(),
                saved.getMotifLibelle(),
                patient.getNomComplet(),
                patient.getTelephone(),
                smsLog.getStatut().name(),
                smsInfo,
                saved.getCreatedAt()
        );
    }

    @Transactional
    public ContactSubmissionResponse submitContactRequest(ContactRequestDto request, HttpServletRequest httpRequest) {
        if (request.website() != null && !request.website().isBlank()) {
            return new ContactSubmissionResponse("MC-CONFIDENTIEL", "Votre demande a été enregistrée.");
        }

        ContactRequest saved = new ContactRequest();
        saved.setReference("MC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        saved.setEtablissementNom(request.etablissementNom().trim());
        saved.setResponsableNom(request.responsableNom().trim());
        saved.setEmail(request.email().trim());
        saved.setTelephone(request.telephone().trim());
        saved.setTypeEtablissement(request.typeEtablissement().trim());
        saved.setObjet(request.objet().trim());
        saved.setMessage(request.message().trim());
        saved.setStatut("NOUVEAU");
        saved.setSourceIp(extractClientIp(httpRequest));
        contactRequestRepository.save(saved);

        return new ContactSubmissionResponse(
                saved.getReference(),
                "Votre demande a été enregistrée. Notre équipe vous répondra sous un délai ouvré."
        );
    }

    @Transactional
    public NewsletterResponse subscribeNewsletter(NewsletterSubscriptionDto request) {
        if (request.website() != null && !request.website().isBlank()) {
            return new NewsletterResponse("Votre inscription a été enregistrée.", true);
        }

        String email = request.email().trim().toLowerCase();
        NewsletterSubscription subscription = newsletterSubscriptionRepository.findByEmailIgnoreCase(email)
                .orElseGet(NewsletterSubscription::new);

        subscription.setEmail(email);
        subscription.setConsentement(request.consentement());
        subscription.setConsentementAt(Instant.now());
        subscription.setUnsubscribedAt(null);
        subscription.setSource("LANDING_CABINET");
        newsletterSubscriptionRepository.save(subscription);

        return new NewsletterResponse(
                "Inscription confirmée. Vous recevrez bientôt les actualités de MonCabinet.",
                true
        );
    }

    @Transactional
    public NewsletterResponse unsubscribeNewsletter(NewsletterUnsubscribeDto request) {
        String email = request.email().trim().toLowerCase();
        NewsletterSubscription subscription = newsletterSubscriptionRepository.findByEmailIgnoreCase(email)
                .orElse(null);

        if (subscription != null) {
            subscription.setConsentement(false);
            subscription.setUnsubscribedAt(Instant.now());
            newsletterSubscriptionRepository.save(subscription);
        }

        return new NewsletterResponse(
                "Votre désinscription a été prise en compte.",
                false
        );
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private CabinetSummaryDto toSummary(Cabinet c, int nbPraticiens) {
        return new CabinetSummaryDto(
                c.getId(),
                c.getSlug(),
                c.getNom(),
                c.getSlogan(),
                c.getAdresse(),
                c.getCommune(),
                c.getTelephone(),
                c.getEmail(),
                c.getHoraires(),
                c.getLogoUrl(),
                nbPraticiens
        );
    }
}
