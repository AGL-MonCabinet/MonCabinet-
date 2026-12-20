package ci.moncabinet.modules.billing.repository;

import ci.moncabinet.modules.billing.domain.TarifActe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TarifActeRepository extends JpaRepository<TarifActe, Long> {
    List<TarifActe> findByCabinetIdAndActifTrueOrderByLibelleAsc(Long cabinetId);
    List<TarifActe> findByCabinetIdOrderByLibelleAsc(Long cabinetId);
    Optional<TarifActe> findByIdAndCabinetId(Long id, Long cabinetId);
}
