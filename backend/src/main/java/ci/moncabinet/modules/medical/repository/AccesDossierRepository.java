package ci.moncabinet.modules.medical.repository;

import ci.moncabinet.modules.medical.domain.AccesDossier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccesDossierRepository extends JpaRepository<AccesDossier, Long> {
    List<AccesDossier> findByCabinetIdAndPatientIdOrderByDateAccesDesc(Long cabinetId, Long patientId);
    List<AccesDossier> findTop100ByCabinetIdOrderByDateAccesDesc(Long cabinetId);
}
