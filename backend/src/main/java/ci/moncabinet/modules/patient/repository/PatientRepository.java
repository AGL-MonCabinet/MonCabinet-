package ci.moncabinet.modules.patient.repository;

import ci.moncabinet.modules.patient.domain.Patient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    Optional<Patient> findByIdAndCabinetId(Long id, Long cabinetId);
    Optional<Patient> findByCabinetIdAndTelephone(Long cabinetId, String telephone);
    List<Patient> findByCabinetIdOrderByNomAscPrenomAsc(Long cabinetId);

    @Query("""
        SELECT p FROM Patient p
        WHERE p.cabinet.id = :cabinetId
          AND (:search IS NULL OR :search = ''
               OR LOWER(p.nom) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(p.prenom) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(p.telephone) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(p.email, '')) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:statut IS NULL OR :statut = '' OR p.statut = :statut)
        ORDER BY p.nom ASC, p.prenom ASC
        """)
    Page<Patient> searchByCabinet(
            @Param("cabinetId") Long cabinetId,
            @Param("search") String search,
            @Param("statut") String statut,
            Pageable pageable);
}
