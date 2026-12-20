package ci.moncabinet.core.security;

import ci.moncabinet.modules.auth.domain.Role;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Set;
import java.util.stream.Collectors;

public class AuthenticatedUser implements UserDetails {

    private final Long id;
    private final Long cabinetId;
    private final String cabinetSlug;
    private final String email;
    private final String fullName;
    private final String passwordHash;
    private final boolean actif;
    private final Set<Role> roles;
    private final Long praticienId;
    private final Long patientId;

    public AuthenticatedUser(
            Long id,
            Long cabinetId,
            String cabinetSlug,
            String email,
            String fullName,
            String passwordHash,
            boolean actif,
            Set<Role> roles,
            Long praticienId,
            Long patientId
    ) {
        this.id = id;
        this.cabinetId = cabinetId;
        this.cabinetSlug = cabinetSlug;
        this.email = email;
        this.fullName = fullName;
        this.passwordHash = passwordHash;
        this.actif = actif;
        this.roles = Set.copyOf(roles);
        this.praticienId = praticienId;
        this.patientId = patientId;
    }

    public Long getId() { return id; }
    public Long getCabinetId() { return cabinetId; }
    public String getCabinetSlug() { return cabinetSlug; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public Set<Role> getRoles() { return roles; }
    public Long getPraticienId() { return praticienId; }
    public Long getPatientId() { return patientId; }

    public boolean hasRole(Role role) {
        return roles.contains(role);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return roles.stream()
                .map(r -> new SimpleGrantedAuthority("ROLE_" + r.name()))
                .collect(Collectors.toSet());
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return actif;
    }
}
