package ci.moncabinet.modules.medical.domain;
import ci.moncabinet.modules.agenda.domain.Praticien;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ordonnance", uniqueConstraints = {
        @UniqueConstraint(name = "uk_ordonnance_cabinet_numero", columnNames = {"cabinet_id", "numero_ordonnance"})
})
public class Ordonnance extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dossier_medical_id", nullable = false)
    private DossierMedical dossierMedical;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "consultation_id")
    private Consultation consultation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "praticien_id", nullable = false)
    private Praticien praticien;

    @Column(name = "numero_ordonnance", nullable = false, length = 60)
    private String numeroOrdonnance;

    @Column(name = "date_ordonnance", nullable = false)
    private LocalDate dateOrdonnance;

    @Column(nullable = false)
    private boolean signee = false;

    @Column(name = "date_signature")
    private Instant dateSignature;

    @Column(name = "instructions_generales", columnDefinition = "TEXT")
    private String instructionsGenerales;

    @OneToMany(mappedBy = "ordonnance", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordre ASC")
    private List<LigneOrdonnance> lignes = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public DossierMedical getDossierMedical() { return dossierMedical; }
    public void setDossierMedical(DossierMedical dossierMedical) { this.dossierMedical = dossierMedical; }
    public Consultation getConsultation() { return consultation; }
    public void setConsultation(Consultation consultation) { this.consultation = consultation; }
    public Praticien getPraticien() { return praticien; }
    public void setPraticien(Praticien praticien) { this.praticien = praticien; }
    public String getNumeroOrdonnance() { return numeroOrdonnance; }
    public void setNumeroOrdonnance(String numeroOrdonnance) { this.numeroOrdonnance = numeroOrdonnance; }
    public LocalDate getDateOrdonnance() { return dateOrdonnance; }
    public void setDateOrdonnance(LocalDate dateOrdonnance) { this.dateOrdonnance = dateOrdonnance; }
    public boolean isSignee() { return signee; }
    public void setSignee(boolean signee) { this.signee = signee; }
    public Instant getDateSignature() { return dateSignature; }
    public void setDateSignature(Instant dateSignature) { this.dateSignature = dateSignature; }
    public String getInstructionsGenerales() { return instructionsGenerales; }
    public void setInstructionsGenerales(String instructionsGenerales) { this.instructionsGenerales = instructionsGenerales; }
    public List<LigneOrdonnance> getLignes() { return lignes; }
    public void setLignes(List<LigneOrdonnance> lignes) { this.lignes = lignes; }
}
