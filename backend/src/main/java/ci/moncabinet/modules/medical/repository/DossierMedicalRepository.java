package ci.moncabinet.modules.medical.repository;

import ci.moncabinet.modules.medical.domain.DossierMedical;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DossierMedicalRepository extends JpaRepository<DossierMedical, Long> {
    Optional<DossierMedical> findByCabinetIdAndPatientId(Long cabinetId, Long patientId);
    Optional<DossierMedical> findByIdAndCabinetId(Long id, Long cabinetId);
}
