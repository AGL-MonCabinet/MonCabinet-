package ci.moncabinet.modules.notification.repository;

import ci.moncabinet.modules.notification.domain.AppNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    List<AppNotification> findTop100ByUtilisateurIdOrderByCreatedAtDesc(Long utilisateurId);

    long countByUtilisateurIdAndReadAtIsNull(Long utilisateurId);

    Optional<AppNotification> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    @Modifying
    @Query("UPDATE AppNotification n SET n.readAt = :readAt WHERE n.utilisateurId = :utilisateurId AND n.readAt IS NULL")
    int markAllRead(@Param("utilisateurId") Long utilisateurId, @Param("readAt") Instant readAt);
}
