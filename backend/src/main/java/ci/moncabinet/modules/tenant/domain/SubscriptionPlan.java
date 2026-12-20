package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "subscription_plan")
public class SubscriptionPlan extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(name = "tarif_mensuel_fcfa", nullable = false)
    private Long tarifMensuelFcfa;

    @Column(name = "tarif_annuel_fcfa", nullable = false)
    private Long tarifAnnuelFcfa;

    @Column(name = "max_praticiens", nullable = false)
    private Integer maxPraticiens = 5;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(name = "badge_label", length = 60)
    private String badgeLabel;

    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public Long getTarifMensuelFcfa() { return tarifMensuelFcfa; }
    public void setTarifMensuelFcfa(Long tarifMensuelFcfa) { this.tarifMensuelFcfa = tarifMensuelFcfa; }
    public Long getTarifAnnuelFcfa() { return tarifAnnuelFcfa; }
    public void setTarifAnnuelFcfa(Long tarifAnnuelFcfa) { this.tarifAnnuelFcfa = tarifAnnuelFcfa; }
    public Integer getMaxPraticiens() { return maxPraticiens; }
    public void setMaxPraticiens(Integer maxPraticiens) { this.maxPraticiens = maxPraticiens; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getBadgeLabel() { return badgeLabel; }
    public void setBadgeLabel(String badgeLabel) { this.badgeLabel = badgeLabel; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
}
