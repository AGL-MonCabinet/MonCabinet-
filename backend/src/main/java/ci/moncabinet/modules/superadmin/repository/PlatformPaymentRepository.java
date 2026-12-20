package ci.moncabinet.modules.superadmin.repository;

import ci.moncabinet.modules.superadmin.domain.PlatformPayment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PlatformPaymentRepository extends JpaRepository<PlatformPayment, Long> {
    List<PlatformPayment> findAllByOrderByDateTransactionDesc();
}
