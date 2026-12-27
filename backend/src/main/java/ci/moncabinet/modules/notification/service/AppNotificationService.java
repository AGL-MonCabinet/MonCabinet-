package ci.moncabinet.modules.notification.service;

import ci.moncabinet.core.common.ResourceNotFoundException;
import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.auth.repository.UtilisateurRepository;
import ci.moncabinet.modules.notification.domain.AppNotification;
import ci.moncabinet.modules.notification.dto.NotificationDtos.NotificationDto;
import ci.moncabinet.modules.notification.repository.AppNotificationRepository;
import ci.moncabinet.modules.patient.domain.Patient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class AppNotificationService {

    private final AppNotificationRepository notificationRepository;
    private final UtilisateurRepository utilisateurRepository;

    public AppNotificationService(
            AppNotificationRepository notificationRepository,
            UtilisateurRepository utilisateurRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.utilisateurRepository = utilisateurRepository;
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> listForUser(Long utilisateurId) {
        return notificationRepository.findTop100ByUtilisateurIdOrderByCreatedAtDesc(utilisateurId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(Long utilisateurId) {
        return notificationRepository.countByUtilisateurIdAndReadAtIsNull(utilisateurId);
    }

    @Transactional
    public NotificationDto markRead(Long utilisateurId, Long notificationId) {
        AppNotification notification = notificationRepository.findByIdAndUtilisateurId(notificationId, utilisateurId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable."));
        if (notification.getReadAt() == null) {
            notification.setReadAt(Instant.now());
            notificationRepository.save(notification);
        }
        return toDto(notification);
    }

    @Transactional
    public void markAllRead(Long utilisateurId) {
        notificationRepository.markAllRead(utilisateurId, Instant.now());
    }

    @Transactional
    public void notifyPatient(Patient patient, String title, String message, String actionTo) {
        if (patient.getUtilisateurId() != null) {
            createForUser(patient.getUtilisateurId(), title, message, "rdv", actionTo);
        }
    }

    @Transactional
    public void notifyCabinetTeam(
            Long cabinetId,
            String title,
            String message,
            String actionTo
    ) {
        utilisateurRepository.findActiveByCabinetIdAndAnyRole(
                        cabinetId,
                        Set.of(Role.RESPONSABLE, Role.SECRETAIRE)
                )
                .forEach(user -> createForUser(user.getId(), title, message, "rdv", actionTo));
    }

    @Transactional
    public void notifyPlatformAdmins(String title, String message, String actionTo) {
        utilisateurRepository.findActivePlatformUsersByRole(Role.SUPER_ADMIN)
                .forEach(user -> createForUser(user.getId(), title, message, "plateforme", actionTo));
    }

    private void createForUser(
            Long utilisateurId,
            String title,
            String message,
            String category,
            String actionTo
    ) {
        AppNotification notification = new AppNotification();
        notification.setUtilisateurId(utilisateurId);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setCategory(category);
        notification.setActionPath(actionTo);
        notificationRepository.save(notification);
    }

    private NotificationDto toDto(AppNotification notification) {
        return new NotificationDto(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getCategory(),
                notification.getCreatedAt(),
                notification.getReadAt() != null,
                notification.getActionPath()
        );
    }
}
