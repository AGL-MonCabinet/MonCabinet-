package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.CabinetDossierHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CabinetDossierHistoryRepository extends JpaRepository<CabinetDossierHistory, Long> {
    List<CabinetDossierHistory> findByDossierIdOrderByDateEvenementDesc(Long dossierId);
}
