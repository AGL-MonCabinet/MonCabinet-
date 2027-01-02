package ci.moncabinet.modules.medical.repository;

import ci.moncabinet.modules.medical.domain.CategorieDocumentMedical;
import ci.moncabinet.modules.medical.domain.DocumentMedical;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentMedicalRepository extends JpaRepository<DocumentMedical, Long> {
    Optional<DocumentMedical> findByIdAndCabinetId(Long id, Long cabinetId);
    List<DocumentMedical> findByCabinetIdOrderByDateDocumentDescIdDesc(Long cabinetId);
    List<DocumentMedical> findByCabinetIdAndCategorieOrderByDateDocumentDescIdDesc(Long cabinetId, CategorieDocumentMedical categorie);
    List<DocumentMedical> findByCabinetIdAndPatientIdOrderByDateDocumentDescIdDesc(Long cabinetId, Long patientId);
}
