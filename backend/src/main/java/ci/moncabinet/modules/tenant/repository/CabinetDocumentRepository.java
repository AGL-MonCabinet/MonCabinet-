package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.CabinetDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CabinetDocumentRepository extends JpaRepository<CabinetDocument, Long> {
    List<CabinetDocument> findByDossierIdOrderByIdAsc(Long dossierId);
    Optional<CabinetDocument> findByIdAndDossierId(Long id, Long dossierId);
}
