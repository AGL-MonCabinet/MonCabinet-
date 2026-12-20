package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.RenouvellementAbonnement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RenouvellementAbonnementRepository extends JpaRepository<RenouvellementAbonnement, Long> {
    List<RenouvellementAbonnement> findByCabinetIdOrderByDateRenouvellementDescIdDesc(Long cabinetId);
}
