package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "renouvellement_abonnement")
public class RenouvellementAbonnement extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "abonnement_id", nullable = false)
    private Abonnement abonnement;

    @Column(name = "montant_fcfa", nullable = false)
    private Long montantFcfa;

    @Column(name = "duree_mois", nullable = false)
    private Integer dureeMois = 12;

    @Column(name = "date_renouvellement", nullable = false)
    private LocalDate dateRenouvellement;

    @Column(name = "enregistre_par_nom", nullable = false, length = 160)
    private String enregistreParNom;

    @Column(length = 100)
    private String reference;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Abonnement getAbonnement() { return abonnement; }
    public void setAbonnement(Abonnement abonnement) { this.abonnement = abonnement; }
    public Long getMontantFcfa() { return montantFcfa; }
    public void setMontantFcfa(Long montantFcfa) { this.montantFcfa = montantFcfa; }
    public Integer getDureeMois() { return dureeMois; }
    public void setDureeMois(Integer dureeMois) { this.dureeMois = dureeMois; }
    public LocalDate getDateRenouvellement() { return dateRenouvellement; }
    public void setDateRenouvellement(LocalDate dateRenouvellement) { this.dateRenouvellement = dateRenouvellement; }
    public String getEnregistreParNom() { return enregistreParNom; }
    public void setEnregistreParNom(String enregistreParNom) { this.enregistreParNom = enregistreParNom; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
}
