package ci.moncabinet.modules.agenda.repository;

import ci.moncabinet.modules.agenda.domain.MotifConsultation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MotifConsultationRepository extends JpaRepository<MotifConsultation, Long> {
    List<MotifConsultation> findByCabinetIdAndActifTrueOrderByLibelleAsc(Long cabinetId);
    List<MotifConsultation> findByCabinetIdOrderByLibelleAsc(Long cabinetId);
    Optional<MotifConsultation> findByIdAndCabinetId(Long id, Long cabinetId);
}
