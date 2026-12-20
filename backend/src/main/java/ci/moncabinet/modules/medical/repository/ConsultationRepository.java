package ci.moncabinet.modules.medical.repository;

import ci.moncabinet.modules.medical.domain.Consultation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConsultationRepository extends JpaRepository<Consultation, Long> {
    List<Consultation> findByCabinetIdAndDossierMedicalIdOrderByDateConsultationDesc(Long cabinetId, Long dossierMedicalId);
    List<Consultation> findByCabinetIdOrderByDateConsultationDesc(Long cabinetId);
    Optional<Consultation> findByIdAndCabinetId(Long id, Long cabinetId);
}
