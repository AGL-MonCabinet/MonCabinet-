package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {
    Optional<SubscriptionPlan> findByCode(String code);
    List<SubscriptionPlan> findByActifTrueOrderByTarifMensuelFcfaAsc();
}
