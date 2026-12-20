package ci.moncabinet.core.security;

import ci.moncabinet.modules.auth.domain.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long accessExpirationMs;
    private final long refreshExpirationMs;
    private final SecureRandom secureRandom = new SecureRandom();

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-expiration-ms}") long accessExpirationMs,
            @Value("${app.jwt.refresh-expiration-ms}") long refreshExpirationMs
    ) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            keyBytes = Arrays.copyOf(keyBytes, 32);
        }
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        this.accessExpirationMs = accessExpirationMs;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public String generateAccessToken(AuthenticatedUser user) {
        Instant now = Instant.now();
        Instant expiry = now.plusMillis(accessExpirationMs);

        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("uid", user.getId());
        if (user.getCabinetId() != null) {
            claims.put("cid", user.getCabinetId());
        }
        if (user.getCabinetSlug() != null) {
            claims.put("cslug", user.getCabinetSlug());
        }
        claims.put("name", user.getFullName());
        claims.put("roles", user.getRoles().stream().map(Enum::name).toList());
        if (user.getPraticienId() != null) {
            claims.put("pid", user.getPraticienId());
        }
        if (user.getPatientId() != null) {
            claims.put("patId", user.getPatientId());
        }

        return Jwts.builder()
                .subject(user.getEmail())
                .claims(claims)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(secretKey)
                .compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    @SuppressWarnings("unchecked")
    public AuthenticatedUser toAuthenticatedUser(Claims claims) {
        Long id = ((Number) claims.get("uid")).longValue();
        Long cabinetId = claims.get("cid") != null ? ((Number) claims.get("cid")).longValue() : null;
        String cabinetSlug = (String) claims.get("cslug");
        String fullName = (String) claims.get("name");
        String email = claims.getSubject();
        List<String> roleStrings = (List<String>) claims.get("roles");
        Set<Role> roles = new HashSet<>();
        if (roleStrings != null) {
            for (String rs : roleStrings) {
                roles.add(Role.valueOf(rs));
            }
        }
        Long praticienId = claims.get("pid") != null ? ((Number) claims.get("pid")).longValue() : null;
        Long patientId = claims.get("patId") != null ? ((Number) claims.get("patId")).longValue() : null;

        return new AuthenticatedUser(id, cabinetId, cabinetSlug, email, fullName, "", true, roles, praticienId, patientId);
    }

    public String generateRawRefreshToken() {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String hashRefreshToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponible", e);
        }
    }

    public long getRefreshExpirationMs() {
        return refreshExpirationMs;
    }

    public long getAccessExpirationMs() {
        return accessExpirationMs;
    }
}
