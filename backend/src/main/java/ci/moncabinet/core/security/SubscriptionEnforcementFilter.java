package ci.moncabinet.core.security;

import ci.moncabinet.core.common.ApiError;
import ci.moncabinet.modules.tenant.domain.Abonnement;
import ci.moncabinet.modules.tenant.domain.StatutAbonnement;
import ci.moncabinet.modules.tenant.repository.AbonnementRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDate;
import java.util.Set;

@Component
public class SubscriptionEnforcementFilter extends OncePerRequestFilter {

    private static final Set<String> WRITE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final AbonnementRepository abonnementRepository;
    private final ObjectMapper objectMapper;

    public SubscriptionEnforcementFilter(AbonnementRepository abonnementRepository, ObjectMapper objectMapper) {
        this.abonnementRepository = abonnementRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String method = request.getMethod();
        String path = request.getRequestURI();

        if (WRITE_METHODS.contains(method)
                && path.startsWith("/api/")
                && !path.startsWith("/api/auth/")
                && !path.startsWith("/api/public/")
                && !path.equals("/api/admin/abonnement/renouveler")) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser user
                    && user.getCabinetId() != null
                    && !user.hasRole(ci.moncabinet.modules.auth.domain.Role.SUPER_ADMIN)) {
                Abonnement abo = abonnementRepository.findByCabinetId(user.getCabinetId()).orElse(null);
                if (abo != null) {
                    boolean expired = abo.getStatut() == StatutAbonnement.EXPIRE
                            || (abo.getDateEcheance() != null && abo.getDateEcheance().isBefore(LocalDate.now()));
                    if (expired) {
                        response.setStatus(HttpStatus.FORBIDDEN.value());
                        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                        response.setCharacterEncoding("UTF-8");
                        ApiError error = new ApiError(
                                HttpStatus.FORBIDDEN.value(),
                                "SUBSCRIPTION_EXPIRED",
                                "Abonnement expiré : le cabinet est actuellement en mode lecture seule. Veuillez renouveler l'abonnement.",
                                path
                        );
                        objectMapper.writeValue(response.getWriter(), error);
                        return;
                    }
                }
            }
        }
        filterChain.doFilter(request, response);
    }
}
