package ci.moncabinet.modules.agenda.repository;

import ci.moncabinet.modules.agenda.domain.Creneau;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface CreneauRepository extends JpaRepository<Creneau, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Creneau c WHERE c.id = :id AND c.cabinet.id = :cabinetId")
    Optional<Creneau> findByIdAndCabinetIdForUpdate(@Param("id") Long id, @Param("cabinetId") Long cabinetId);

    Optional<Creneau> findByIdAndCabinetId(Long id, Long cabinetId);

    List<Creneau> findByCabinetIdAndDateCreneauBetweenOrderByDateCreneauAscHeureDebutAsc(
            Long cabinetId, LocalDate start, LocalDate end);

    List<Creneau> findByCabinetIdAndPraticienIdAndDateCreneauBetweenOrderByDateCreneauAscHeureDebutAsc(
            Long cabinetId, Long praticienId, LocalDate start, LocalDate end);

    List<Creneau> findByCabinetIdAndPraticienIdAndDateCreneauAndStatutOrderByHeureDebutAsc(
            Long cabinetId, Long praticienId, LocalDate dateCreneau, StatutCreneau statut);

    boolean existsByCabinetIdAndPraticienIdAndDateCreneauAndHeureDebut(
            Long cabinetId, Long praticienId, LocalDate dateCreneau, LocalTime heureDebut);
}
