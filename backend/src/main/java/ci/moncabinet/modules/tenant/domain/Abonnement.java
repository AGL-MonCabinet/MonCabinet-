package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.tenant.domain.StatutAbonnement;
import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "abonnement")
public class Abonnement extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false, unique = true)
    private Cabinet cabinet;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutAbonnement statut;

    @Column(name = "tarif_annuel_fcfa", nullable = false)
    private Long tarifAnnuelFcfa = 350000L;

    @Column(name = "date_debut", nullable = false)
    private LocalDate dateDebut;

    @Column(name = "date_fin_essai", nullable = false)
    private LocalDate dateFinEssai;

    @Column(name = "date_echeance", nullable = false)
    private LocalDate dateEcheance;

    @Column(name = "plan_code", nullable = false, length = 40)
    private String planCode = "ESSENTIEL";

    @Column(name = "plan_nom", nullable = false, length = 80)
    private String planNom = "Cabinet Essentiel";

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public StatutAbonnement getStatut() { return statut; }
    public void setStatut(StatutAbonnement statut) { this.statut = statut; }
    public Long getTarifAnnuelFcfa() { return tarifAnnuelFcfa; }
    public void setTarifAnnuelFcfa(Long tarifAnnuelFcfa) { this.tarifAnnuelFcfa = tarifAnnuelFcfa; }
    public LocalDate getDateDebut() { return dateDebut; }
    public void setDateDebut(LocalDate dateDebut) { this.dateDebut = dateDebut; }
    public LocalDate getDateFinEssai() { return dateFinEssai; }
    public void setDateFinEssai(LocalDate dateFinEssai) { this.dateFinEssai = dateFinEssai; }
    public LocalDate getDateEcheance() { return dateEcheance; }
    public void setDateEcheance(LocalDate dateEcheance) { this.dateEcheance = dateEcheance; }
    public String getPlanCode() { return planCode; }
    public void setPlanCode(String planCode) { this.planCode = planCode; }
    public String getPlanNom() { return planNom; }
    public void setPlanNom(String planNom) { this.planNom = planNom; }
}
