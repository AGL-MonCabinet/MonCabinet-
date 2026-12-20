package ci.moncabinet.modules.billing.repository;

import ci.moncabinet.modules.billing.domain.Paiement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PaiementRepository extends JpaRepository<Paiement, Long> {
    @Query("""
        SELECT p FROM Paiement p
        JOIN FETCH p.facture f
        JOIN FETCH f.patient
        WHERE p.cabinet.id = :cabinetId AND p.facture.id = :factureId
        ORDER BY p.datePaiement DESC
        """)
    List<Paiement> findByCabinetIdAndFactureIdOrderByDatePaiementDesc(
            @Param("cabinetId") Long cabinetId,
            @Param("factureId") Long factureId);

    @Query("""
        SELECT p FROM Paiement p
        JOIN FETCH p.facture f
        JOIN FETCH f.patient
        WHERE p.cabinet.id = :cabinetId
          AND p.datePaiement >= :start AND p.datePaiement < :end
        ORDER BY p.datePaiement DESC
        """)
    List<Paiement> findByCabinetIdAndDatePaiementRange(
            @Param("cabinetId") Long cabinetId,
            @Param("start") Instant start,
            @Param("end") Instant end);

    Optional<Paiement> findByIdAndCabinetId(Long id, Long cabinetId);

    @Query("""
        SELECT p FROM Paiement p
        JOIN FETCH p.facture f
        JOIN FETCH f.patient
        WHERE p.cabinet.id = :cabinetId
        ORDER BY p.datePaiement DESC
        """)
    List<Paiement> findTop50ByCabinetIdOrderByDatePaiementDesc(@Param("cabinetId") Long cabinetId);
}
