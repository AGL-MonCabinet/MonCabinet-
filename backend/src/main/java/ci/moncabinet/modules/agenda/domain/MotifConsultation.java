package ci.moncabinet.modules.agenda.domain;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "motif_consultation")
public class MotifConsultation extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @Column(nullable = false, length = 160)
    private String libelle;

    @Column(name = "duree_minutes", nullable = false)
    private Integer dureeMinutes = 30;

    @Column(name = "tarif_fcfa", nullable = false)
    private Long tarifFcfa = 15000L;

    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public String getLibelle() { return libelle; }
    public void setLibelle(String libelle) { this.libelle = libelle; }
    public Integer getDureeMinutes() { return dureeMinutes; }
    public void setDureeMinutes(Integer dureeMinutes) { this.dureeMinutes = dureeMinutes; }
    public Long getTarifFcfa() { return tarifFcfa; }
    public void setTarifFcfa(Long tarifFcfa) { this.tarifFcfa = tarifFcfa; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
}
