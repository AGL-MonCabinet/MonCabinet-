package ci.moncabinet.modules.auth.repository;

import ci.moncabinet.modules.auth.domain.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);
    void deleteByUtilisateurId(Long utilisateurId);
}
