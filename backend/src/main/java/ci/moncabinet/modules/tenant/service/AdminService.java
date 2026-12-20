package ci.moncabinet.modules.tenant.service;
import ci.moncabinet.modules.auth.service.AuthService;
import ci.moncabinet.modules.portal.dto.PublicDtos;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos;

import ci.moncabinet.core.common.ConflictException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.tenant.domain.StatutAbonnement;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos.*;
import ci.moncabinet.modules.portal.dto.PublicDtos.CabinetSummaryDto;
import ci.moncabinet.modules.portal.dto.PublicDtos.MotifPublicDto;
import ci.moncabinet.modules.portal.dto.PublicDtos.PraticienPublicDto;
import ci.moncabinet.modules.portal.dto.PublicDtos.TarifPublicDto;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class AdminService {

    private static final ZoneId ABIDJAN_ZONE = ZoneId.of("Africa/Abidjan");

    private final CabinetRepository cabinetRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PraticienRepository praticienRepository;
    private final MotifConsultationRepository motifRepository;
    private final TarifActeRepository tarifActeRepository;
    private final AbonnementRepository abonnementRepository;
    private final RenouvellementAbonnementRepository renouvellementRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminService(
            CabinetRepository cabinetRepository,
            UtilisateurRepository utilisateurRepository,
            PraticienRepository praticienRepository,
            MotifConsultationRepository motifRepository,
            TarifActeRepository tarifActeRepository,
            AbonnementRepository abonnementRepository,
            RenouvellementAbonnementRepository renouvellementRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.cabinetRepository = cabinetRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.praticienRepository = praticienRepository;
        this.motifRepository = motifRepository;
        this.tarifActeRepository = tarifActeRepository;
        this.abonnementRepository = abonnementRepository;
        this.renouvellementRepository = renouvellementRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public CabinetSummaryDto getCabinet(Long cabinetId) {
        Cabinet c = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        int count = praticienRepository.findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(cabinetId).size();
        return new CabinetSummaryDto(
                c.getId(), c.getSlug(), c.getNom(), c.getSlogan(), c.getAdresse(),
                c.getCommune(), c.getTelephone(), c.getEmail(), c.getHoraires(), c.getLogoUrl(), count
        );
    }

    @Transactional
    public CabinetSummaryDto updateCabinet(Long cabinetId, UpdateCabinetRequest req) {
        Cabinet c = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        c.setNom(req.nom().trim());
        c.setSlogan(req.slogan().trim());
        c.setAdresse(req.adresse().trim());
        c.setCommune(req.commune().trim());
        c.setTelephone(AuthService.normalizePhone(req.telephone()));
        c.setEmail(req.email().trim());
        c.setHoraires(req.horaires().trim());
        c.setLogoUrl(req.logoUrl());
        cabinetRepository.save(c);
        return getCabinet(cabinetId);
    }

    @Transactional(readOnly = true)
    public List<StaffAccountDto> listStaff(Long cabinetId) {
        return utilisateurRepository.findByCabinetIdOrderByNomAscPrenomAsc(cabinetId).stream()
                .filter(u -> !u.getRoles().equals(java.util.Set.of(Role.PATIENT)))
                .map(this::toStaffDto)
                .toList();
    }

    @Transactional
    public StaffAccountDto createStaff(Long cabinetId, CreateStaffRequest req) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        if (utilisateurRepository.existsByCabinetIdAndEmailIgnoreCase(cabinetId, req.email().trim())) {
            throw new ConflictException("EMAIL_EXISTS", "Un compte avec cette adresse e-mail existe déjà dans ce cabinet.");
        }

        Utilisateur u = new Utilisateur();
        u.setCabinet(cabinet);
        u.setNom(req.nom().trim());
        u.setPrenom(req.prenom().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setTelephone(AuthService.normalizePhone(req.telephone()));
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setRoles(req.roles());
        u.setActif(true);
        Utilisateur saved = utilisateurRepository.save(u);

        if (req.roles().contains(Role.PRATICIEN)) {
            Praticien p = new Praticien();
            p.setCabinet(cabinet);
            p.setUtilisateur(saved);
            p.setNom(saved.getNom());
            p.setPrenom(saved.getPrenom());
            p.setSpecialite(req.specialite() != null && !req.specialite().isBlank() ? req.specialite().trim() : "Médecine générale");
            p.setNumeroOrdre(req.numeroOrdre());
            p.setTarifConsultationFcfa(req.tarifConsultationFcfa() != null ? req.tarifConsultationFcfa() : 15000L);
            p.setCouleurAgenda(req.couleurAgenda() != null && !req.couleurAgenda().isBlank() ? req.couleurAgenda() : "#087F63");
            p.setActif(true);
            praticienRepository.save(p);
        }

        return toStaffDto(saved);
    }

    @Transactional
    public StaffAccountDto updateStaff(Long cabinetId, Long userId, UpdateStaffRequest req) {
        Utilisateur u = utilisateurRepository.findByIdAndCabinetId(userId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Compte personnel introuvable."));
        u.setNom(req.nom().trim());
        u.setPrenom(req.prenom().trim());
        u.setTelephone(AuthService.normalizePhone(req.telephone()));
        u.setRoles(req.roles());
        u.setActif(req.actif());
        Utilisateur saved = utilisateurRepository.save(u);

        Praticien existingPrat = praticienRepository.findByUtilisateurId(saved.getId()).orElse(null);
        if (req.roles().contains(Role.PRATICIEN)) {
            Praticien p = existingPrat != null ? existingPrat : new Praticien();
            p.setCabinet(saved.getCabinet());
            p.setUtilisateur(saved);
            p.setNom(saved.getNom());
            p.setPrenom(saved.getPrenom());
            if (req.specialite() != null && !req.specialite().isBlank()) p.setSpecialite(req.specialite().trim());
            else if (p.getSpecialite() == null) p.setSpecialite("Médecine générale");
            p.setNumeroOrdre(req.numeroOrdre());
            if (req.tarifConsultationFcfa() != null) p.setTarifConsultationFcfa(req.tarifConsultationFcfa());
            if (req.couleurAgenda() != null && !req.couleurAgenda().isBlank()) p.setCouleurAgenda(req.couleurAgenda());
            p.setActif(req.actif());
            praticienRepository.save(p);
        } else if (existingPrat != null) {
            existingPrat.setActif(false);
            praticienRepository.save(existingPrat);
        }

        return toStaffDto(saved);
    }

    @Transactional
    public void resetStaffPassword(Long cabinetId, Long userId, ResetPasswordRequest req) {
        Utilisateur u = utilisateurRepository.findByIdAndCabinetId(userId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Compte introuvable."));
        u.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        u.setFailedLoginAttempts(0);
        u.setLockedUntil(null);
        utilisateurRepository.save(u);
    }

    @Transactional(readOnly = true)
    public List<PraticienPublicDto> listPraticiens(Long cabinetId) {
        return praticienRepository.findByCabinetIdOrderByNomAscPrenomAsc(cabinetId).stream()
                .map(p -> new PraticienPublicDto(
                        p.getId(), p.getNom(), p.getPrenom(), p.getNomComplet(),
                        p.getSpecialite(), p.getBio(), p.getNumeroOrdre(),
                        p.getTarifConsultationFcfa(), p.getCouleurAgenda()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MotifPublicDto> listMotifs(Long cabinetId) {
        return motifRepository.findByCabinetIdOrderByLibelleAsc(cabinetId).stream()
                .map(m -> new MotifPublicDto(m.getId(), m.getLibelle(), m.getDureeMinutes(), m.getTarifFcfa()))
                .toList();
    }

    @Transactional
    public MotifPublicDto saveMotif(Long cabinetId, Long id, SaveMotifRequest req) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        MotifConsultation m = id != null
                ? motifRepository.findByIdAndCabinetId(id, cabinetId).orElseThrow(() -> new ResourceNotFoundException("Motif introuvable."))
                : new MotifConsultation();
        m.setCabinet(cabinet);
        m.setLibelle(req.libelle().trim());
        m.setDureeMinutes(req.dureeMinutes());
        m.setTarifFcfa(req.tarifFcfa());
        m.setActif(req.actif());
        MotifConsultation saved = motifRepository.save(m);
        return new MotifPublicDto(saved.getId(), saved.getLibelle(), saved.getDureeMinutes(), saved.getTarifFcfa());
    }

    @Transactional(readOnly = true)
    public List<TarifPublicDto> listTarifActes(Long cabinetId) {
        return tarifActeRepository.findByCabinetIdOrderByLibelleAsc(cabinetId).stream()
                .map(t -> new TarifPublicDto(t.getId(), t.getCode(), t.getLibelle(), t.getTarifFcfa()))
                .toList();
    }

    @Transactional
    public TarifPublicDto saveTarifActe(Long cabinetId, Long id, SaveTarifActeRequest req) {
        Cabinet cabinet = cabinetRepository.findById(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        TarifActe t = id != null
                ? tarifActeRepository.findByIdAndCabinetId(id, cabinetId).orElseThrow(() -> new ResourceNotFoundException("Tarif introuvable."))
                : new TarifActe();
        t.setCabinet(cabinet);
        t.setCode(req.code().trim().toUpperCase());
        t.setLibelle(req.libelle().trim());
        t.setTarifFcfa(req.tarifFcfa());
        t.setActif(req.actif());
        TarifActe saved = tarifActeRepository.save(t);
        return new TarifPublicDto(saved.getId(), saved.getCode(), saved.getLibelle(), saved.getTarifFcfa());
    }

    @Transactional(readOnly = true)
    public AbonnementDetailDto getAbonnement(Long cabinetId) {
        Abonnement abo = abonnementRepository.findByCabinetId(cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Abonnement introuvable."));
        LocalDate today = LocalDate.now(ABIDJAN_ZONE);
        boolean expired = abo.getStatut() == StatutAbonnement.EXPIRE
                || (abo.getDateEcheance() != null && abo.getDateEcheance().isBefore(today));
        long jours = abo.getDateEcheance() != null
                ? Math.max(0L, ChronoUnit.DAYS.between(today, abo.getDateEcheance()))
                : 0L;

        List<RenouvellementDto> history = renouvellementRepository
                .findByCabinetIdOrderByDateRenouvellementDescIdDesc(cabinetId).stream()
                .map(r -> new RenouvellementDto(
                        r.getId(), r.getMontantFcfa(), r.getDureeMois(),
                        r.getDateRenouvellement(), r.getEnregistreParNom(), r.getReference()
                ))
                .toList();

        return new AbonnementDetailDto(
                abo.getId(),
                expired ? StatutAbonnement.EXPIRE : abo.getStatut(),
                abo.getTarifAnnuelFcfa(),
                abo.getDateDebut(),
                abo.getDateFinEssai(),
                abo.getDateEcheance(),
                jours,
                expired,
                history
        );
    }

    @Transactional
    public AbonnementDetailDto renewAbonnement(AuthenticatedUser user, RenewAbonnementRequest req) {
        Abonnement abo = abonnementRepository.findByCabinetId(user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Abonnement introuvable."));
        LocalDate today = LocalDate.now(ABIDJAN_ZONE);
        LocalDate baseDate = (abo.getDateEcheance() != null && abo.getDateEcheance().isAfter(today))
                ? abo.getDateEcheance()
                : today;

        abo.setStatut(StatutAbonnement.ACTIF);
        abo.setDateEcheance(baseDate.plusMonths(req.dureeMois()));
        abonnementRepository.save(abo);

        RenouvellementAbonnement ren = new RenouvellementAbonnement();
        ren.setCabinet(abo.getCabinet());
        ren.setAbonnement(abo);
        ren.setMontantFcfa(req.montantFcfa());
        ren.setDureeMois(req.dureeMois());
        ren.setDateRenouvellement(today);
        ren.setEnregistreParNom(user.getFullName());
        ren.setReference(req.reference() != null && !req.reference().isBlank() ? req.reference().trim() : "REN-" + today);
        renouvellementRepository.save(ren);

        return getAbonnement(user.getCabinetId());
    }

    private StaffAccountDto toStaffDto(Utilisateur u) {
        Praticien p = praticienRepository.findByUtilisateurId(u.getId()).orElse(null);
        return new StaffAccountDto(
                u.getId(),
                u.getNom(),
                u.getPrenom(),
                u.getNomComplet(),
                u.getEmail(),
                u.getTelephone(),
                u.getRoles(),
                u.isActif(),
                p != null ? p.getId() : null,
                p != null ? p.getSpecialite() : null,
                p != null ? p.getTarifConsultationFcfa() : null
        );
    }
}
