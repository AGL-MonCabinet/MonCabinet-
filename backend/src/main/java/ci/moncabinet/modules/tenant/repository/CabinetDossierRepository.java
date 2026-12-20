package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.CabinetDossier;
import ci.moncabinet.modules.tenant.domain.StatutDossierCabinet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CabinetDossierRepository extends JpaRepository<CabinetDossier, Long> {
    Optional<CabinetDossier> findByNumeroDossierIgnoreCase(String numeroDossier);
    Optional<CabinetDossier> findByCabinetId(Long cabinetId);
    List<CabinetDossier> findAllByOrderByDateSoumissionDesc();
    List<CabinetDossier> findByStatutOrderByDateSoumissionDesc(StatutDossierCabinet statut);
    long countByStatut(StatutDossierCabinet statut);

    @Query("SELECT d FROM CabinetDossier d JOIN FETCH d.cabinet WHERE UPPER(d.numeroDossier) = UPPER(:numero)")
    Optional<CabinetDossier> findDetailedByNumeroDossier(@Param("numero") String numero);
}
