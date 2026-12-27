package ci.moncabinet.modules.auth.repository;

import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.auth.domain.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {
    Optional<Utilisateur> findByCabinetIdAndEmailIgnoreCase(Long cabinetId, String email);
    Optional<Utilisateur> findByIdAndCabinetId(Long id, Long cabinetId);
    List<Utilisateur> findByCabinetIdOrderByNomAscPrenomAsc(Long cabinetId);
    boolean existsByCabinetIdAndEmailIgnoreCase(Long cabinetId, String email);

    @Query("SELECT u FROM Utilisateur u JOIN FETCH u.cabinet c WHERE LOWER(u.email) = LOWER(:email) AND c.slug = :slug")
    Optional<Utilisateur> findByEmailAndCabinetSlug(@Param("email") String email, @Param("slug") String slug);

    @Query("SELECT u FROM Utilisateur u LEFT JOIN FETCH u.cabinet WHERE LOWER(u.email) = LOWER(:email)")
    List<Utilisateur> findAllByEmailIgnoreCase(@Param("email") String email);

    @Query("SELECT u FROM Utilisateur u LEFT JOIN FETCH u.cabinet ORDER BY u.nom ASC, u.prenom ASC")
    List<Utilisateur> findAllWithCabinetOrderByNom();

    Optional<Utilisateur> findByCabinetIdAndPatientId(Long cabinetId, Long patientId);

    @Query("SELECT DISTINCT u FROM Utilisateur u JOIN u.roles role WHERE u.cabinet.id = :cabinetId AND u.actif = true AND role IN :roles")
    List<Utilisateur> findActiveByCabinetIdAndAnyRole(
            @Param("cabinetId") Long cabinetId,
            @Param("roles") Set<Role> roles
    );

    @Query("SELECT DISTINCT u FROM Utilisateur u JOIN u.roles role WHERE u.cabinet IS NULL AND u.actif = true AND role = :role")
    List<Utilisateur> findActivePlatformUsersByRole(@Param("role") Role role);
}
