package ci.moncabinet.modules.portal.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "newsletter_subscription")
public class NewsletterSubscription extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(nullable = false)
    private boolean consentement;

    @Column(name = "consentement_at")
    private Instant consentementAt;

    @Column(name = "unsubscribed_at")
    private Instant unsubscribedAt;

    @Column(nullable = false, length = 40)
    private String source = "LANDING_CABINET";

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public boolean isConsentement() { return consentement; }
    public void setConsentement(boolean consentement) { this.consentement = consentement; }
    public Instant getConsentementAt() { return consentementAt; }
    public void setConsentementAt(Instant consentementAt) { this.consentementAt = consentementAt; }
    public Instant getUnsubscribedAt() { return unsubscribedAt; }
    public void setUnsubscribedAt(Instant unsubscribedAt) { this.unsubscribedAt = unsubscribedAt; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
}
