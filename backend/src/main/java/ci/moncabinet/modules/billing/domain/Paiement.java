package ci.moncabinet.modules.billing.domain;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.billing.domain.ModePaiement;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "paiement")
public class Paiement extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "facture_id", nullable = false)
    private Facture facture;

    @Column(name = "montant_fcfa", nullable = false)
    private Long montantFcfa;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode_paiement", nullable = false, length = 30)
    private ModePaiement modePaiement;

    @Column(name = "reference_transaction", length = 120)
    private String referenceTransaction;

    @Column(name = "date_paiement", nullable = false)
    private Instant datePaiement = Instant.now();

    @Column(name = "enregistre_par_id")
    private Long enregistreParId;

    @Column(name = "enregistre_par_nom", nullable = false, length = 160)
    private String enregistreParNom;

    @Column(length = 255)
    private String notes;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Facture getFacture() { return facture; }
    public void setFacture(Facture facture) { this.facture = facture; }
    public Long getMontantFcfa() { return montantFcfa; }
    public void setMontantFcfa(Long montantFcfa) { this.montantFcfa = montantFcfa; }
    public ModePaiement getModePaiement() { return modePaiement; }
    public void setModePaiement(ModePaiement modePaiement) { this.modePaiement = modePaiement; }
    public String getReferenceTransaction() { return referenceTransaction; }
    public void setReferenceTransaction(String referenceTransaction) { this.referenceTransaction = referenceTransaction; }
    public Instant getDatePaiement() { return datePaiement; }
    public void setDatePaiement(Instant datePaiement) { this.datePaiement = datePaiement; }
    public Long getEnregistreParId() { return enregistreParId; }
    public void setEnregistreParId(Long enregistreParId) { this.enregistreParId = enregistreParId; }
    public String getEnregistreParNom() { return enregistreParNom; }
    public void setEnregistreParNom(String enregistreParNom) { this.enregistreParNom = enregistreParNom; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
