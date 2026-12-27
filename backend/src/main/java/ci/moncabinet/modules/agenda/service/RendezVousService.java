package ci.moncabinet.modules.agenda.service;
import ci.moncabinet.modules.agenda.dto.AgendaDtos;
import ci.moncabinet.modules.billing.service.FacturationService;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ConflictException;
import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.auth.domain.*;
import ci.moncabinet.modules.tenant.domain.*;
import ci.moncabinet.modules.patient.domain.*;
import ci.moncabinet.modules.agenda.domain.*;
import ci.moncabinet.modules.medical.domain.*;
import ci.moncabinet.modules.billing.domain.*;
import ci.moncabinet.modules.notification.domain.*;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.agenda.domain.SourceReservation;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.agenda.dto.AgendaDtos.*;
import ci.moncabinet.modules.auth.repository.*;
import ci.moncabinet.modules.tenant.repository.*;
import ci.moncabinet.modules.patient.repository.*;
import ci.moncabinet.modules.agenda.repository.*;
import ci.moncabinet.modules.medical.repository.*;
import ci.moncabinet.modules.billing.repository.*;
import ci.moncabinet.modules.notification.repository.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.notification.service.AppNotificationService;
import ci.moncabinet.modules.notification.service.SmsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class RendezVousService {

    private final DisponibiliteRepository disponibiliteRepository;
    private final CreneauRepository creneauRepository;
    private final RendezVousRepository rendezVousRepository;
    private final PraticienRepository praticienRepository;
    private final PatientRepository patientRepository;
    private final MotifConsultationRepository motifRepository;
    private final CabinetRepository cabinetRepository;
    private final FactureRepository factureRepository;
    private final FacturationService facturationService;
    private final SmsService smsService;
    private final AppNotificationService notificationService;

    public RendezVousService(
            DisponibiliteRepository disponibiliteRepository,
            CreneauRepository creneauRepository,
            RendezVousRepository rendezVousRepository,
            PraticienRepository praticienRepository,
            PatientRepository patientRepository,
            MotifConsultationRepository motifRepository,
            CabinetRepository cabinetRepository,
            FactureRepository factureRepository,
            FacturationService facturationService,
            SmsService smsService,
            AppNotificationService notificationService
    ) {
        this.disponibiliteRepository = disponibiliteRepository;
        this.creneauRepository = creneauRepository;
        this.rendezVousRepository = rendezVousRepository;
        this.praticienRepository = praticienRepository;
        this.patientRepository = patientRepository;
        this.motifRepository = motifRepository;
        this.cabinetRepository = cabinetRepository;
        this.factureRepository = factureRepository;
        this.facturationService = facturationService;
        this.smsService = smsService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<DisponibiliteDto> listDisponibilites(Long cabinetId, Long praticienId, LocalDate start, LocalDate end) {
        List<Disponibilite> list = praticienId != null
                ? disponibiliteRepository.findByCabinetIdAndPraticienIdAndDateDisponibiliteBetweenOrderByDateDisponibiliteAscHeureDebutAsc(cabinetId, praticienId, start, end)
                : disponibiliteRepository.findByCabinetIdAndDateDisponibiliteBetweenOrderByDateDisponibiliteAscHeureDebutAsc(cabinetId, start, end);

        return list.stream().map(d -> new DisponibiliteDto(
                d.getId(),
                d.getPraticien().getId(),
                d.getPraticien().getNomComplet(),
                d.getDateDisponibilite(),
                d.getHeureDebut(),
                d.getHeureFin(),
                d.getDureeCreneauMinutes(),
                d.getNote()
        )).toList();
    }

    @Transactional
    public DisponibiliteDto createDisponibilite(AuthenticatedUser user, CreateDisponibiliteRequest request) {
        Long targetPraticienId = request.praticienId() != null ? request.praticienId() : user.getPraticienId();
        if (targetPraticienId == null) {
            throw new BusinessException("PRATICIEN_REQUIRED", "Veuillez sélectionner un praticien.");
        }
        if (user.hasRole(Role.PRATICIEN) && !user.hasRole(Role.SECRETAIRE) && !user.hasRole(Role.RESPONSABLE)) {
            if (!targetPraticienId.equals(user.getPraticienId())) {
                throw new ForbiddenException("Un praticien ne peut déclarer que ses propres disponibilités.");
            }
        }
        if (!request.heureFin().isAfter(request.heureDebut())) {
            throw new BusinessException("INVALID_TIME_RANGE", "L'heure de fin doit être postérieure à l'heure de début.");
        }

        Cabinet cabinet = cabinetRepository.findById(user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Cabinet introuvable."));
        Praticien praticien = praticienRepository.findByIdAndCabinetId(targetPraticienId, user.getCabinetId())
                .orElseThrow(() -> new ResourceNotFoundException("Praticien introuvable dans ce cabinet."));

        Disponibilite disp = new Disponibilite();
        disp.setCabinet(cabinet);
        disp.setPraticien(praticien);
        disp.setDateDisponibilite(request.dateDisponibilite());
        disp.setHeureDebut(request.heureDebut());
        disp.setHeureFin(request.heureFin());
        disp.setDureeCreneauMinutes(request.dureeCreneauMinutes());
        disp.setNote(request.note());

        Disponibilite saved = disponibiliteRepository.save(disp);
        return new DisponibiliteDto(
                saved.getId(),
                praticien.getId(),
                praticien.getNomComplet(),
                saved.getDateDisponibilite(),
                saved.getHeureDebut(),
                saved.getHeureFin(),
                saved.getDureeCreneauMinutes(),
                saved.getNote()
        );
    }

    @Transactional
    public List<CreneauDto> generateCreneaux(Long cabinetId, GenerateCreneauxRequest request) {
        Disponibilite disp = disponibiliteRepository.findByIdAndCabinetId(request.disponibiliteId(), cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Disponibilité introuvable."));

        List<CreneauDto> created = new ArrayList<>();
        LocalTime cursor = disp.getHeureDebut();
        int step = disp.getDureeCreneauMinutes();

        while (!cursor.plusMinutes(step).isAfter(disp.getHeureFin())) {
            LocalTime slotEnd = cursor.plusMinutes(step);
            boolean exists = creneauRepository.existsByCabinetIdAndPraticienIdAndDateCreneauAndHeureDebut(
                    cabinetId, disp.getPraticien().getId(), disp.getDateDisponibilite(), cursor);
            if (!exists) {
                Creneau c = new Creneau();
                c.setCabinet(disp.getCabinet());
                c.setPraticien(disp.getPraticien());
                c.setDisponibilite(disp);
                c.setDateCreneau(disp.getDateDisponibilite());
                c.setHeureDebut(cursor);
                c.setHeureFin(slotEnd);
                c.setQuota(request.quota());
                c.setStatut(StatutCreneau.OUVERT);
                created.add(toCreneauDto(creneauRepository.save(c)));
            }
            cursor = slotEnd;
        }
        return created;
    }

    @Transactional(readOnly = true)
    public List<CreneauDto> listCreneaux(Long cabinetId, Long praticienId, LocalDate start, LocalDate end) {
        List<Creneau> list = praticienId != null
                ? creneauRepository.findByCabinetIdAndPraticienIdAndDateCreneauBetweenOrderByDateCreneauAscHeureDebutAsc(cabinetId, praticienId, start, end)
                : creneauRepository.findByCabinetIdAndDateCreneauBetweenOrderByDateCreneauAscHeureDebutAsc(cabinetId, start, end);
        return list.stream().map(this::toCreneauDto).toList();
    }

    @Transactional
    public CreneauDto updateCreneauQuota(Long cabinetId, Long creneauId, UpdateQuotaRequest request) {
        Creneau creneau = creneauRepository.findByIdAndCabinetIdForUpdate(creneauId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Créneau introuvable."));
        long activeCount = rendezVousRepository.countByCreneauIdAndStatutNot(creneauId, StatutRendezVous.ANNULE);
        if (request.quota() < activeCount) {
            throw new ConflictException("QUOTA_BELOW_BOOKED", "Le quota ne peut pas être inférieur au nombre de réservations actives (" + activeCount + ").");
        }
        creneau.setQuota(request.quota());
        if (request.statut() != null) {
            creneau.setStatut(request.statut());
        } else {
            creneau.setStatut(activeCount >= request.quota() ? StatutCreneau.COMPLET : StatutCreneau.OUVERT);
        }
        return toCreneauDto(creneauRepository.save(creneau));
    }

    @Transactional(readOnly = true)
    public List<RendezVousDto> listRendezVous(AuthenticatedUser user, LocalDate start, LocalDate end, Long praticienId, StatutRendezVous statut) {
        Long effectivePraticienId = praticienId;
        if (user.hasRole(Role.PRATICIEN) && !user.hasRole(Role.SECRETAIRE) && !user.hasRole(Role.RESPONSABLE)) {
            effectivePraticienId = user.getPraticienId();
        }
        return rendezVousRepository.findByCabinetAndPeriod(user.getCabinetId(), start, end, effectivePraticienId, statut)
                .stream()
                .map(this::toRendezVousDto)
                .toList();
    }

    @Transactional
    public RendezVousDto createBySecretariat(Long cabinetId, CreateRendezVousRequest request) {
        Patient patient = patientRepository.findByIdAndCabinetId(request.patientId(), cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient introuvable dans ce cabinet."));

        RendezVous saved = bookSlotTransactionally(
                cabinetId,
                patient,
                request.creneauId(),
                request.motifId(),
                request.motifLibelle(),
                SourceReservation.SECRETARIAT,
                request.notes()
        );
        smsService.sendAppointmentConfirmation(saved);
        return toRendezVousDto(saved);
    }

    @Transactional
    public RendezVous bookSlotTransactionally(
            Long cabinetId,
            Patient patient,
            Long creneauId,
            Long motifId,
            String motifLibelle,
            SourceReservation source,
            String notes
    ) {
        Creneau creneau = creneauRepository.findByIdAndCabinetIdForUpdate(creneauId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Créneau introuvable."));

        if (creneau.getStatut() == StatutCreneau.FERME) {
            throw new ConflictException("SLOT_CLOSED", "Ce créneau est fermé.");
        }

        // RG2 : Vérification transactionnelle du quota sous verrou pessimiste
        long activeBookings = rendezVousRepository.countByCreneauIdAndStatutNot(creneauId, StatutRendezVous.ANNULE);
        if (activeBookings >= creneau.getQuota() || creneau.getStatut() == StatutCreneau.COMPLET) {
            throw new ConflictException("SLOT_FULL", "Ce créneau est complet (quota atteint). Veuillez en choisir un autre.");
        }

        // RG4 : Un patient ne peut pas avoir deux rendez-vous le même jour avec le même praticien
        boolean alreadySameDay = rendezVousRepository.existsByCabinetIdAndPatientIdAndPraticienIdAndDateRdvAndStatutNot(
                cabinetId, patient.getId(), creneau.getPraticien().getId(), creneau.getDateCreneau(), StatutRendezVous.ANNULE);
        if (alreadySameDay) {
            throw new ConflictException(
                    "DUPLICATE_SAME_DAY_RDV",
                    "Ce patient possède déjà un rendez-vous actif ce jour-là avec " + creneau.getPraticien().getNomComplet() + "."
            );
        }

        MotifConsultation motif = null;
        if (motifId != null) {
            motif = motifRepository.findByIdAndCabinetId(motifId, cabinetId).orElse(null);
        }

        RendezVous rdv = new RendezVous();
        rdv.setCabinet(creneau.getCabinet());
        rdv.setPatient(patient);
        rdv.setPraticien(creneau.getPraticien());
        rdv.setCreneau(creneau);
        rdv.setMotif(motif);
        rdv.setMotifLibelle(motifLibelle != null && !motifLibelle.isBlank() ? motifLibelle.trim() : (motif != null ? motif.getLibelle() : "Consultation"));
        rdv.setDateRdv(creneau.getDateCreneau());
        rdv.setHeureDebut(creneau.getHeureDebut());
        rdv.setHeureFin(creneau.getHeureFin());
        rdv.setStatut(StatutRendezVous.PLANIFIE);
        rdv.setSource(source);
        rdv.setNotes(notes);

        RendezVous saved = rendezVousRepository.save(rdv);

        if (activeBookings + 1 >= creneau.getQuota()) {
            creneau.setStatut(StatutCreneau.COMPLET);
            creneauRepository.save(creneau);
        }

        String appointmentDate = saved.getDateRdv() + " à " + saved.getHeureDebut();
        notificationService.notifyPatient(
                saved.getPatient(),
                "Rendez-vous confirmé",
                "Votre rendez-vous du " + appointmentDate + " est confirmé.",
                "/patient/rendez-vous"
        );
        if (source == SourceReservation.EN_LIGNE) {
            notificationService.notifyCabinetTeam(
                    cabinetId,
                    "Nouvelle réservation en ligne",
                    "Un patient a réservé le rendez-vous du " + appointmentDate + ".",
                    "/pro/agenda"
            );
        }

        return saved;
    }

    @Transactional
    public RendezVousDto updateRendezVous(AuthenticatedUser user, Long rdvId, UpdateRendezVousRequest request) {
        Long cabinetId = user.getCabinetId();
        RendezVous rdv = rendezVousRepository.findByIdAndCabinetId(rdvId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));

        // Vérification spécifique patient (ne peut modifier que ses propres RDV)
        if (user.hasRole(Role.PATIENT) && !user.hasRole(Role.SECRETAIRE) && !user.hasRole(Role.RESPONSABLE)) {
            if (user.getPatientId() == null || !user.getPatientId().equals(rdv.getPatient().getId())) {
                throw new ForbiddenException("Vous ne pouvez modifier que vos propres rendez-vous.");
            }
        }

        // Report vers un nouveau créneau (RG2 + RG3 + RG4)
        if (request.creneauId() != null && !request.creneauId().equals(rdv.getCreneau().getId())) {
            Creneau oldCreneau = creneauRepository.findByIdAndCabinetIdForUpdate(rdv.getCreneau().getId(), cabinetId)
                    .orElseThrow(() -> new ResourceNotFoundException("Ancien créneau introuvable."));
            Creneau newCreneau = creneauRepository.findByIdAndCabinetIdForUpdate(request.creneauId(), cabinetId)
                    .orElseThrow(() -> new ResourceNotFoundException("Nouveau créneau introuvable."));

            if (newCreneau.getStatut() == StatutCreneau.FERME) {
                throw new ConflictException("SLOT_CLOSED", "Le nouveau créneau est fermé.");
            }
            long activeNew = rendezVousRepository.countByCreneauIdAndStatutNot(newCreneau.getId(), StatutRendezVous.ANNULE);
            if (activeNew >= newCreneau.getQuota() || newCreneau.getStatut() == StatutCreneau.COMPLET) {
                throw new ConflictException("SLOT_FULL", "Le nouveau créneau sélectionné est déjà complet.");
            }

            boolean duplicate = rendezVousRepository.existsByCabinetIdAndPatientIdAndPraticienIdAndDateRdvAndStatutNotAndIdNot(
                    cabinetId, rdv.getPatient().getId(), newCreneau.getPraticien().getId(), newCreneau.getDateCreneau(), StatutRendezVous.ANNULE, rdv.getId());
            if (duplicate) {
                throw new ConflictException("DUPLICATE_SAME_DAY_RDV", "Le patient a déjà un autre rendez-vous ce jour-là avec ce praticien.");
            }

            rdv.setCreneau(newCreneau);
            rdv.setPraticien(newCreneau.getPraticien());
            rdv.setDateRdv(newCreneau.getDateCreneau());
            rdv.setHeureDebut(newCreneau.getHeureDebut());
            rdv.setHeureFin(newCreneau.getHeureFin());
            if (rdv.getStatut() == StatutRendezVous.ANNULE) {
                rdv.setStatut(StatutRendezVous.PLANIFIE);
            }

            rendezVousRepository.save(rdv);
            refreshCreneauStatus(oldCreneau);
            refreshCreneauStatus(newCreneau);
        }

        if (request.motifId() != null) {
            motifRepository.findByIdAndCabinetId(request.motifId(), cabinetId).ifPresent(rdv::setMotif);
        }
        if (request.motifLibelle() != null && !request.motifLibelle().isBlank()) {
            rdv.setMotifLibelle(request.motifLibelle().trim());
        }
        if (request.notes() != null) {
            rdv.setNotes(request.notes());
        }
        if (request.statut() != null) {
            applyStatusTransition(rdv, request.statut());
        }

        return toRendezVousDto(rendezVousRepository.save(rdv));
    }

    @Transactional
    public RendezVousDto cancelRendezVous(AuthenticatedUser user, Long rdvId) {
        Long cabinetId = user.getCabinetId();
        RendezVous rdv = rendezVousRepository.findByIdAndCabinetId(rdvId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));

        if (user.hasRole(Role.PATIENT) && !user.hasRole(Role.SECRETAIRE) && !user.hasRole(Role.RESPONSABLE)) {
            if (user.getPatientId() == null || !user.getPatientId().equals(rdv.getPatient().getId())) {
                throw new ForbiddenException("Vous ne pouvez annuler que vos propres rendez-vous.");
            }
        }

        if (rdv.getStatut() == StatutRendezVous.ANNULE) {
            return toRendezVousDto(rdv);
        }

        Creneau creneau = creneauRepository.findByIdAndCabinetIdForUpdate(rdv.getCreneau().getId(), cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Créneau introuvable."));
        rdv.setStatut(StatutRendezVous.ANNULE);
        RendezVous saved = rendezVousRepository.save(rdv);
        refreshCreneauStatus(creneau);
        String appointmentDate = saved.getDateRdv() + " à " + saved.getHeureDebut();
        if (user.hasRole(Role.PATIENT)) {
            notificationService.notifyCabinetTeam(
                    cabinetId,
                    "Rendez-vous annulé",
                    "Un patient a annulé le rendez-vous du " + appointmentDate + ".",
                    "/pro/agenda"
            );
        } else {
            notificationService.notifyPatient(
                    saved.getPatient(),
                    "Rendez-vous annulé",
                    "Votre rendez-vous du " + appointmentDate + " a été annulé par le cabinet.",
                    "/patient/rendez-vous"
            );
        }
        return toRendezVousDto(saved);
    }

    @Transactional
    public RendezVousDto markArrived(Long cabinetId, Long rdvId) {
        RendezVous rdv = rendezVousRepository.findByIdAndCabinetId(rdvId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));
        if (rdv.getStatut() == StatutRendezVous.ANNULE) {
            throw new ConflictException("RDV_CANCELLED", "Impossible de marquer l'arrivée d'un rendez-vous annulé.");
        }
        applyStatusTransition(rdv, StatutRendezVous.ARRIVE);
        return toRendezVousDto(rendezVousRepository.save(rdv));
    }

    @Transactional
    public AdminSendSmsResult triggerReminder(Long cabinetId, Long rdvId) {
        RendezVous rdv = rendezVousRepository.findByIdAndCabinetId(rdvId, cabinetId)
                .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));
        SmsLog log = smsService.sendAppointmentReminder(rdv);
        return new AdminSendSmsResult(log.getStatut().name(), log.getErreurMessage());
    }

    public record AdminSendSmsResult(String statut, String message) {}

    private void applyStatusTransition(RendezVous rdv, StatutRendezVous target) {
        StatutRendezVous current = rdv.getStatut();
        if (current == target) {
            return;
        }
        rdv.setStatut(target);
        if (target == StatutRendezVous.ARRIVE) {
            if (rdv.getArriveA() == null) {
                rdv.setArriveA(Instant.now());
            }
            rdv.getPatient().setDerniereVisite(rdv.getDateRdv());
            patientRepository.save(rdv.getPatient());
            // Génération automatique de la facture à l'arrivée du patient
            facturationService.generateAutomaticInvoiceForArrival(rdv);
        } else if (target == StatutRendezVous.TERMINE) {
            if (rdv.getTermineA() == null) {
                rdv.setTermineA(Instant.now());
            }
            facturationService.generateAutomaticInvoiceForArrival(rdv);
        } else if (target == StatutRendezVous.ANNULE) {
            Creneau c = creneauRepository.findByIdAndCabinetIdForUpdate(rdv.getCreneau().getId(), rdv.getCabinet().getId()).orElse(null);
            if (c != null) {
                rendezVousRepository.save(rdv);
                refreshCreneauStatus(c);
            }
        }
    }

    private void refreshCreneauStatus(Creneau creneau) {
        if (creneau.getStatut() == StatutCreneau.FERME) {
            return;
        }
        long activeCount = rendezVousRepository.countByCreneauIdAndStatutNot(creneau.getId(), StatutRendezVous.ANNULE);
        creneau.setStatut(activeCount >= creneau.getQuota() ? StatutCreneau.COMPLET : StatutCreneau.OUVERT);
        creneauRepository.save(creneau);
    }

    public CreneauDto toCreneauDto(Creneau c) {
        long reserved = rendezVousRepository.countByCreneauIdAndStatutNot(c.getId(), StatutRendezVous.ANNULE);
        long remaining = Math.max(0L, c.getQuota() - reserved);
        return new CreneauDto(
                c.getId(),
                c.getPraticien().getId(),
                c.getPraticien().getNomComplet(),
                c.getPraticien().getCouleurAgenda(),
                c.getDateCreneau(),
                c.getHeureDebut(),
                c.getHeureFin(),
                c.getQuota(),
                reserved,
                remaining,
                c.getStatut()
        );
    }

    public RendezVousDto toRendezVousDto(RendezVous r) {
        Long factureId = factureRepository.findByCabinetIdAndRendezVousId(r.getCabinet().getId(), r.getId())
                .map(Facture::getId)
                .orElse(null);
        return new RendezVousDto(
                r.getId(),
                r.getPatient().getId(),
                r.getPatient().getNomComplet(),
                r.getPatient().getTelephone(),
                r.getPraticien().getId(),
                r.getPraticien().getNomComplet(),
                r.getPraticien().getSpecialite(),
                r.getPraticien().getCouleurAgenda(),
                r.getCreneau().getId(),
                r.getMotif() != null ? r.getMotif().getId() : null,
                r.getMotifLibelle(),
                r.getDateRdv(),
                r.getHeureDebut(),
                r.getHeureFin(),
                r.getStatut(),
                r.getSource(),
                r.getNotes(),
                r.isRappelEnvoye(),
                r.getArriveA(),
                r.getTermineA(),
                factureId
        );
    }
}
