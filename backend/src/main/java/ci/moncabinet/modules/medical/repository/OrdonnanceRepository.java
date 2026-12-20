package ci.moncabinet.modules.medical.repository;

import ci.moncabinet.modules.medical.domain.Ordonnance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OrdonnanceRepository extends JpaRepository<Ordonnance, Long> {
    @Query("""
        SELECT DISTINCT o FROM Ordonnance o
        LEFT JOIN FETCH o.lignes
        JOIN FETCH o.praticien
        JOIN FETCH o.dossierMedical dm
        JOIN FETCH dm.patient
        WHERE o.cabinet.id = :cabinetId
        ORDER BY o.dateOrdonnance DESC, o.id DESC
        """)
    List<Ordonnance> findAllByCabinetIdWithDetails(@Param("cabinetId") Long cabinetId);

    @Query("""
        SELECT DISTINCT o FROM Ordonnance o
        LEFT JOIN FETCH o.lignes
        JOIN FETCH o.praticien
        JOIN FETCH o.dossierMedical dm
        JOIN FETCH dm.patient
        WHERE o.cabinet.id = :cabinetId AND dm.id = :dossierId
        ORDER BY o.dateOrdonnance DESC, o.id DESC
        """)
    List<Ordonnance> findByCabinetIdAndDossierMedicalIdWithDetails(
            @Param("cabinetId") Long cabinetId,
            @Param("dossierId") Long dossierId);

    @Query("""
        SELECT o FROM Ordonnance o
        LEFT JOIN FETCH o.lignes
        JOIN FETCH o.praticien
        JOIN FETCH o.dossierMedical dm
        JOIN FETCH dm.patient
        WHERE o.id = :id AND o.cabinet.id = :cabinetId
        """)
    Optional<Ordonnance> findByIdAndCabinetIdWithDetails(@Param("id") Long id, @Param("cabinetId") Long cabinetId);

    long countByCabinetId(Long cabinetId);
}
