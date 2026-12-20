package ci.moncabinet.modules.agenda.repository;

import ci.moncabinet.modules.agenda.domain.Praticien;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PraticienRepository extends JpaRepository<Praticien, Long> {
    List<Praticien> findByCabinetIdAndActifTrueOrderByNomAscPrenomAsc(Long cabinetId);
    List<Praticien> findByCabinetIdInAndActifTrueOrderByNomAscPrenomAsc(List<Long> cabinetIds);
    List<Praticien> findByCabinetIdOrderByNomAscPrenomAsc(Long cabinetId);
    Optional<Praticien> findByIdAndCabinetId(Long id, Long cabinetId);
    Optional<Praticien> findByUtilisateurId(Long utilisateurId);
}
