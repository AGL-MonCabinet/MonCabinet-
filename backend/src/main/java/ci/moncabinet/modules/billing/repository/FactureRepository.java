package ci.moncabinet.modules.billing.repository;

import ci.moncabinet.modules.billing.domain.Facture;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FactureRepository extends JpaRepository<Facture, Long> {
    @Query("""
        SELECT DISTINCT f FROM Facture f
        LEFT JOIN FETCH f.lignes
        JOIN FETCH f.patient
        WHERE f.cabinet.id = :cabinetId
          AND (:statut IS NULL OR f.statut = :statut)
          AND (:search IS NULL OR :search = ''
               OR LOWER(f.numeroFacture) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(f.patient.nom) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(f.patient.prenom) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(f.patient.telephone) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY f.dateEmission DESC, f.id DESC
        """)
    List<Facture> searchByCabinet(
            @Param("cabinetId") Long cabinetId,
            @Param("statut") StatutFacture statut,
            @Param("search") String search);

    @Query("""
        SELECT f FROM Facture f
        LEFT JOIN FETCH f.lignes
        JOIN FETCH f.patient
        WHERE f.id = :id AND f.cabinet.id = :cabinetId
        """)
    Optional<Facture> findByIdAndCabinetIdWithDetails(@Param("id") Long id, @Param("cabinetId") Long cabinetId);

    Optional<Facture> findByCabinetIdAndRendezVousId(Long cabinetId, Long rendezVousId);
    long countByCabinetId(Long cabinetId);
    List<Facture> findByCabinetIdAndDateEmissionBetween(Long cabinetId, LocalDate start, LocalDate end);
    List<Facture> findByCabinetIdAndStatutInAndDateEcheanceBefore(Long cabinetId, List<StatutFacture> statuts, LocalDate date);
}
