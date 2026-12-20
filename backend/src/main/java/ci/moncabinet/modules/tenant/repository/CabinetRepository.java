package ci.moncabinet.modules.tenant.repository;

import ci.moncabinet.modules.tenant.domain.Cabinet;
import ci.moncabinet.modules.tenant.domain.StatutDossierCabinet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CabinetRepository extends JpaRepository<Cabinet, Long> {
    Optional<Cabinet> findBySlugAndActifTrue(String slug);
    Optional<Cabinet> findBySlug(String slug);
    boolean existsBySlug(String slug);
    List<Cabinet> findByActifTrueOrderByNomAsc();

    @Query("""
            select c from Cabinet c
            where c.actif = true
              and c.profilPublie = true
              and c.coordonneesValidees = true
              and c.latitude is not null
              and c.longitude is not null
              and lower(c.ville) = 'abidjan'
              and exists (
                  select d.id from CabinetDossier d
                  where d.cabinet = c and d.statut = :statut
              )
            order by c.nom asc
            """)
    List<Cabinet> findPublishedAbidjanMapEntries(@Param("statut") StatutDossierCabinet statut);
}
