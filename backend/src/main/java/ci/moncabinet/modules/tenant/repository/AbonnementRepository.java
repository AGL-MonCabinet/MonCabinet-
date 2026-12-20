package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.Abonnement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AbonnementRepository extends JpaRepository<Abonnement, Long> {
    Optional<Abonnement> findByCabinetId(Long cabinetId);
}
