package ci.moncabinet.modules.superadmin.domain;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.tenant.domain.Cabinet;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "platform_payment")
public class PlatformPayment extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @Column(name = "etablissement_nom", nullable = false, length = 160)
    private String etablissementNom;

    @Column(name = "plan_nom", nullable = false, length = 80)
    private String planNom;

    @Column(name = "moyen_paiement", nullable = false, length = 40)
    private String moyenPaiement;

    @Column(name = "montant_fcfa", nullable = false)
    private Long montantFcfa;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutPlatformPayment statut = StatutPlatformPayment.VALIDE;

    @Column(name = "date_transaction", nullable = false)
    private Instant dateTransaction = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public String getEtablissementNom() { return etablissementNom; }
    public void setEtablissementNom(String etablissementNom) { this.etablissementNom = etablissementNom; }
    public String getPlanNom() { return planNom; }
    public void setPlanNom(String planNom) { this.planNom = planNom; }
    public String getMoyenPaiement() { return moyenPaiement; }
    public void setMoyenPaiement(String moyenPaiement) { this.moyenPaiement = moyenPaiement; }
    public Long getMontantFcfa() { return montantFcfa; }
    public void setMontantFcfa(Long montantFcfa) { this.montantFcfa = montantFcfa; }
    public StatutPlatformPayment getStatut() { return statut; }
    public void setStatut(StatutPlatformPayment statut) { this.statut = statut; }
    public Instant getDateTransaction() { return dateTransaction; }
    public void setDateTransaction(Instant dateTransaction) { this.dateTransaction = dateTransaction; }
}
