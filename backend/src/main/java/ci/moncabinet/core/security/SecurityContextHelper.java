package ci.moncabinet.core.security;
import ci.moncabinet.modules.auth.domain.Utilisateur;

import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.modules.auth.domain.Role;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityContextHelper {

    public AuthenticatedUser getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthenticatedUser user)) {
            throw new ForbiddenException("UNAUTHORIZED", "Utilisateur non authentifié.");
        }
        return user;
    }

    public Long getCurrentCabinetId() {
        return getCurrentUser().getCabinetId();
    }

    public boolean hasRole(Role role) {
        return getCurrentUser().hasRole(role);
    }
}
