package ci.moncabinet.modules.billing.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "ligne_facture")
public class LigneFacture extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "facture_id", nullable = false)
    private Facture facture;

    @Column(nullable = false, length = 200)
    private String libelle;

    @Column(nullable = false)
    private Integer quantite = 1;

    @Column(name = "prix_unitaire_fcfa", nullable = false)
    private Long prixUnitaireFcfa;

    @Column(name = "montant_ligne_fcfa", nullable = false)
    private Long montantLigneFcfa;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Facture getFacture() { return facture; }
    public void setFacture(Facture facture) { this.facture = facture; }
    public String getLibelle() { return libelle; }
    public void setLibelle(String libelle) { this.libelle = libelle; }
    public Integer getQuantite() { return quantite; }
    public void setQuantite(Integer quantite) { this.quantite = quantite; }
    public Long getPrixUnitaireFcfa() { return prixUnitaireFcfa; }
    public void setPrixUnitaireFcfa(Long prixUnitaireFcfa) { this.prixUnitaireFcfa = prixUnitaireFcfa; }
    public Long getMontantLigneFcfa() { return montantLigneFcfa; }
    public void setMontantLigneFcfa(Long montantLigneFcfa) { this.montantLigneFcfa = montantLigneFcfa; }
}
