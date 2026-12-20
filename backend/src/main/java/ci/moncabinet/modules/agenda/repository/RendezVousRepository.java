package ci.moncabinet.modules.agenda.repository;

import ci.moncabinet.modules.agenda.domain.RendezVous;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RendezVousRepository extends JpaRepository<RendezVous, Long> {
    Optional<RendezVous> findByIdAndCabinetId(Long id, Long cabinetId);

    long countByCreneauIdAndStatutNot(Long creneauId, StatutRendezVous statut);

    boolean existsByCabinetIdAndPatientIdAndPraticienIdAndDateRdvAndStatutNot(
            Long cabinetId, Long patientId, Long praticienId, LocalDate dateRdv, StatutRendezVous statut);

    boolean existsByCabinetIdAndPatientIdAndPraticienIdAndDateRdvAndStatutNotAndIdNot(
            Long cabinetId, Long patientId, Long praticienId, LocalDate dateRdv, StatutRendezVous statut, Long id);

    @Query("""
        SELECT r FROM RendezVous r
        JOIN FETCH r.patient
        JOIN FETCH r.praticien
        JOIN FETCH r.creneau
        WHERE r.cabinet.id = :cabinetId
          AND r.dateRdv BETWEEN :start AND :end
          AND (:praticienId IS NULL OR r.praticien.id = :praticienId)
          AND (:statut IS NULL OR r.statut = :statut)
        ORDER BY r.dateRdv ASC, r.heureDebut ASC
        """)
    List<RendezVous> findByCabinetAndPeriod(
            @Param("cabinetId") Long cabinetId,
            @Param("start") LocalDate start,
            @Param("end") LocalDate end,
            @Param("praticienId") Long praticienId,
            @Param("statut") StatutRendezVous statut);

    @Query("""
        SELECT r FROM RendezVous r
        JOIN FETCH r.praticien
        JOIN FETCH r.creneau
        WHERE r.cabinet.id = :cabinetId AND r.patient.id = :patientId
        ORDER BY r.dateRdv DESC, r.heureDebut DESC
        """)
    List<RendezVous> findByCabinetIdAndPatientIdOrderByDateRdvDescHeureDebutDesc(
            @Param("cabinetId") Long cabinetId,
            @Param("patientId") Long patientId);

    List<RendezVous> findByDateRdvAndStatutAndRappelEnvoyeFalse(LocalDate dateRdv, StatutRendezVous statut);
}
