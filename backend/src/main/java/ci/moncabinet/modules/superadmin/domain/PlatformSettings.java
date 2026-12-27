package ci.moncabinet.modules.superadmin.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "platform_settings")
public class PlatformSettings extends AuditableEntity {

    @Id
    private Long id;

    @Column(name = "cabinet_registration_enabled", nullable = false)
    private boolean cabinetRegistrationEnabled;

    @Column(name = "support_email", nullable = false, length = 160)
    private String supportEmail;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public boolean isCabinetRegistrationEnabled() { return cabinetRegistrationEnabled; }
    public void setCabinetRegistrationEnabled(boolean cabinetRegistrationEnabled) {
        this.cabinetRegistrationEnabled = cabinetRegistrationEnabled;
    }
    public String getSupportEmail() { return supportEmail; }
    public void setSupportEmail(String supportEmail) { this.supportEmail = supportEmail; }
}
