package ci.moncabinet.modules.notification.repository;

import ci.moncabinet.modules.notification.domain.SmsLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SmsLogRepository extends JpaRepository<SmsLog, Long> {
    List<SmsLog> findTop100ByCabinetIdOrderByCreatedAtDesc(Long cabinetId);
}
