package ci.moncabinet.modules.billing.domain;
import ci.moncabinet.modules.agenda.domain.RendezVous;
import ci.moncabinet.modules.medical.domain.Consultation;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "facture", uniqueConstraints = {
        @UniqueConstraint(name = "uk_facture_cabinet_numero", columnNames = {"cabinet_id", "numero_facture"})
})
public class Facture extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @Column(name = "numero_facture", nullable = false, length = 60)
    private String numeroFacture;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rendez_vous_id")
    private RendezVous rendezVous;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "consultation_id")
    private Consultation consultation;

    @Column(name = "date_emission", nullable = false)
    private LocalDate dateEmission;

    @Column(name = "date_echeance", nullable = false)
    private LocalDate dateEcheance;

    @Column(name = "montant_total_fcfa", nullable = false)
    private Long montantTotalFcfa = 0L;

    @Column(name = "montant_paye_fcfa", nullable = false)
    private Long montantPayeFcfa = 0L;

    @Column(name = "montant_brut_fcfa")
    private Long montantBrutFcfa;

    @Column(name = "couverture_assurance_libelle", length = 120)
    private String couvertureAssuranceLibelle;

    @Column(name = "taux_couverture_pct", nullable = false)
    private Integer tauxCouverturePct = 0;

    @Column(name = "montant_couverture_fcfa", nullable = false)
    private Long montantCouvertureFcfa = 0L;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutFacture statut = StatutFacture.EN_ATTENTE;

    @Column(length = 255)
    private String notes;

    @OneToMany(mappedBy = "facture", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<LigneFacture> lignes = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public String getNumeroFacture() { return numeroFacture; }
    public void setNumeroFacture(String numeroFacture) { this.numeroFacture = numeroFacture; }
    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }
    public RendezVous getRendezVous() { return rendezVous; }
    public void setRendezVous(RendezVous rendezVous) { this.rendezVous = rendezVous; }
    public Consultation getConsultation() { return consultation; }
    public void setConsultation(Consultation consultation) { this.consultation = consultation; }
    public LocalDate getDateEmission() { return dateEmission; }
    public void setDateEmission(LocalDate dateEmission) { this.dateEmission = dateEmission; }
    public LocalDate getDateEcheance() { return dateEcheance; }
    public void setDateEcheance(LocalDate dateEcheance) { this.dateEcheance = dateEcheance; }
    public Long getMontantTotalFcfa() { return montantTotalFcfa; }
    public void setMontantTotalFcfa(Long montantTotalFcfa) { this.montantTotalFcfa = montantTotalFcfa; }
    public Long getMontantPayeFcfa() { return montantPayeFcfa; }
    public void setMontantPayeFcfa(Long montantPayeFcfa) { this.montantPayeFcfa = montantPayeFcfa; }
    public Long getMontantBrutFcfa() { return montantBrutFcfa; }
    public void setMontantBrutFcfa(Long montantBrutFcfa) { this.montantBrutFcfa = montantBrutFcfa; }
    public String getCouvertureAssuranceLibelle() { return couvertureAssuranceLibelle; }
    public void setCouvertureAssuranceLibelle(String couvertureAssuranceLibelle) { this.couvertureAssuranceLibelle = couvertureAssuranceLibelle; }
    public Integer getTauxCouverturePct() { return tauxCouverturePct; }
    public void setTauxCouverturePct(Integer tauxCouverturePct) { this.tauxCouverturePct = tauxCouverturePct; }
    public Long getMontantCouvertureFcfa() { return montantCouvertureFcfa; }
    public void setMontantCouvertureFcfa(Long montantCouvertureFcfa) { this.montantCouvertureFcfa = montantCouvertureFcfa; }
    public StatutFacture getStatut() { return statut; }
    public void setStatut(StatutFacture statut) { this.statut = statut; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public List<LigneFacture> getLignes() { return lignes; }
    public void setLignes(List<LigneFacture> lignes) { this.lignes = lignes; }
}
