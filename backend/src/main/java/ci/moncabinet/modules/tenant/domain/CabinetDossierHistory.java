package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "cabinet_dossier_history")
public class CabinetDossierHistory extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dossier_id", nullable = false)
    private CabinetDossier dossier;

    @Column(nullable = false, length = 160)
    private String evenement;

    @Column(nullable = false, length = 160)
    private String auteur;

    @Column(length = 255)
    private String details;

    @Column(name = "date_evenement", nullable = false)
    private Instant dateEvenement = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public CabinetDossier getDossier() { return dossier; }
    public void setDossier(CabinetDossier dossier) { this.dossier = dossier; }
    public String getEvenement() { return evenement; }
    public void setEvenement(String evenement) { this.evenement = evenement; }
    public String getAuteur() { return auteur; }
    public void setAuteur(String auteur) { this.auteur = auteur; }
    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }
    public Instant getDateEvenement() { return dateEvenement; }
    public void setDateEvenement(Instant dateEvenement) { this.dateEvenement = dateEvenement; }
}
