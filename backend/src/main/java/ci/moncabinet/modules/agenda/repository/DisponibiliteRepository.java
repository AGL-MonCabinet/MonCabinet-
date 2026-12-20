package ci.moncabinet.modules.agenda.repository;

import ci.moncabinet.modules.agenda.domain.Disponibilite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DisponibiliteRepository extends JpaRepository<Disponibilite, Long> {
    List<Disponibilite> findByCabinetIdAndDateDisponibiliteBetweenOrderByDateDisponibiliteAscHeureDebutAsc(
            Long cabinetId, LocalDate start, LocalDate end);
    List<Disponibilite> findByCabinetIdAndPraticienIdAndDateDisponibiliteBetweenOrderByDateDisponibiliteAscHeureDebutAsc(
            Long cabinetId, Long praticienId, LocalDate start, LocalDate end);
    Optional<Disponibilite> findByIdAndCabinetId(Long id, Long cabinetId);
}
