package ci.moncabinet.modules.medical.repository;

import ci.moncabinet.modules.medical.domain.CategorieDocumentMedical;
import ci.moncabinet.modules.medical.domain.DocumentMedical;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentMedicalRepository extends JpaRepository<DocumentMedical, Long> {
    List<DocumentMedical> findByCabinetIdOrderByDateDocumentDescIdDesc(Long cabinetId);
    List<DocumentMedical> findByCabinetIdAndCategorieOrderByDateDocumentDescIdDesc(Long cabinetId, CategorieDocumentMedical categorie);
    List<DocumentMedical> findByCabinetIdAndPatientIdOrderByDateDocumentDescIdDesc(Long cabinetId, Long patientId);
}
