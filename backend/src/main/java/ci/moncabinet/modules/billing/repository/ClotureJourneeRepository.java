package ci.moncabinet.modules.billing.repository;

import ci.moncabinet.modules.billing.domain.ClotureJournee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ClotureJourneeRepository extends JpaRepository<ClotureJournee, Long> {
    Optional<ClotureJournee> findByCabinetIdAndDateCloture(Long cabinetId, LocalDate dateCloture);
    List<ClotureJournee> findByCabinetIdOrderByDateClotureDesc(Long cabinetId);
}
