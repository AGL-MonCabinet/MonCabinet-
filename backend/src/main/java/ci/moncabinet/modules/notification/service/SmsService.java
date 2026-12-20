package ci.moncabinet.modules.notification.service;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos;

import ci.moncabinet.modules.tenant.domain.Cabinet;
import ci.moncabinet.modules.agenda.domain.RendezVous;
import ci.moncabinet.modules.notification.domain.SmsLog;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import ci.moncabinet.modules.notification.domain.StatutSms;
import ci.moncabinet.modules.notification.domain.TypeSms;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos.SmsLogDto;
import ci.moncabinet.modules.agenda.repository.RendezVousRepository;
import ci.moncabinet.modules.notification.repository.SmsLogRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class SmsService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final SmsGateway smsGateway;
    private final SmsLogRepository smsLogRepository;
    private final RendezVousRepository rendezVousRepository;

    public SmsService(
            SmsGateway smsGateway,
            SmsLogRepository smsLogRepository,
            RendezVousRepository rendezVousRepository
    ) {
        this.smsGateway = smsGateway;
        this.smsLogRepository = smsLogRepository;
        this.rendezVousRepository = rendezVousRepository;
    }

    @Transactional
    public SmsLog sendAndLog(
            Cabinet cabinet,
            RendezVous rendezVous,
            String telephone,
            String nomDestinataire,
            TypeSms type,
            String contenu
    ) {
        SmsGateway.SmsSendResult result = smsGateway.sendSms(telephone, contenu);
        SmsLog log = new SmsLog();
        log.setCabinet(cabinet);
        log.setRendezVous(rendezVous);
        log.setDestinataireTelephone(telephone);
        log.setDestinataireNom(nomDestinataire);
        log.setTypeSms(type);
        log.setContenu(contenu);
        log.setStatut(result.statut());
        log.setPasserelle(result.passerelle());
        log.setErreurMessage(result.erreurMessage());
        if (result.statut() == StatutSms.ENVOYE) {
            log.setSentAt(Instant.now());
        }
        return smsLogRepository.save(log);
    }

    @Transactional
    public SmsLog sendAppointmentConfirmation(RendezVous rdv) {
        String msg = String.format(
                "%s : RDV confirmé le %s à %s avec %s (%s). Pour modifier ou annuler, consultez MonCabinet.",
                rdv.getCabinet().getNom(),
                rdv.getDateRdv().format(DATE_FMT),
                rdv.getHeureDebut().format(TIME_FMT),
                rdv.getPraticien().getNomComplet(),
                rdv.getMotifLibelle()
        );
        return sendAndLog(
                rdv.getCabinet(),
                rdv,
                rdv.getPatient().getTelephone(),
                rdv.getPatient().getNomComplet(),
                TypeSms.CONFIRMATION,
                msg
        );
    }

    @Transactional
    public SmsLog sendAppointmentReminder(RendezVous rdv) {
        String msg = String.format(
                "Rappel %s : Vous avez rendez-vous le %s à %s avec %s.",
                rdv.getCabinet().getNom(),
                rdv.getDateRdv().format(DATE_FMT),
                rdv.getHeureDebut().format(TIME_FMT),
                rdv.getPraticien().getNomComplet()
        );
        SmsLog log = sendAndLog(
                rdv.getCabinet(),
                rdv,
                rdv.getPatient().getTelephone(),
                rdv.getPatient().getNomComplet(),
                TypeSms.RAPPEL,
                msg
        );
        if (log.getStatut() == StatutSms.ENVOYE) {
            rdv.setRappelEnvoye(true);
            rendezVousRepository.save(rdv);
        }
        return log;
    }

    @Scheduled(cron = "0 0 18 * * *", zone = "Africa/Abidjan")
    @Transactional
    public void sendDayBeforeReminders() {
        LocalDate tomorrow = LocalDate.now(ZoneId.of("Africa/Abidjan")).plusDays(1);
        List<RendezVous> rdvs = rendezVousRepository.findByDateRdvAndStatutAndRappelEnvoyeFalse(tomorrow, StatutRendezVous.PLANIFIE);
        for (RendezVous rdv : rdvs) {
            if (rdv.getPatient().isRappelSmsActif()) {
                sendAppointmentReminder(rdv);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<SmsLogDto> listLogs(Long cabinetId) {
        return smsLogRepository.findTop100ByCabinetIdOrderByCreatedAtDesc(cabinetId).stream()
                .map(s -> new SmsLogDto(
                        s.getId(),
                        s.getRendezVous() != null ? s.getRendezVous().getId() : null,
                        s.getDestinataireTelephone(),
                        s.getDestinataireNom(),
                        s.getTypeSms(),
                        s.getContenu(),
                        s.getStatut(),
                        s.getPasserelle(),
                        s.getErreurMessage(),
                        s.getSentAt(),
                        s.getCreatedAt()
                ))
                .toList();
    }
}
