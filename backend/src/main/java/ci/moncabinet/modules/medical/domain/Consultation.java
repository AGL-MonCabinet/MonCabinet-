package ci.moncabinet.modules.medical.domain;
import ci.moncabinet.modules.agenda.domain.Praticien;
import ci.moncabinet.modules.agenda.domain.RendezVous;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "consultation")
public class Consultation extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dossier_medical_id", nullable = false)
    private DossierMedical dossierMedical;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "praticien_id", nullable = false)
    private Praticien praticien;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rendez_vous_id")
    private RendezVous rendezVous;

    @Column(name = "date_consultation", nullable = false)
    private Instant dateConsultation = Instant.now();

    @Column(nullable = false, length = 255)
    private String motif;

    @Column(columnDefinition = "TEXT")
    private String observations;

    @Column(columnDefinition = "TEXT")
    private String diagnostic;

    @Column(name = "actes_realises", columnDefinition = "TEXT")
    private String actesRealises;

    @Column(name = "notes_complementaires", columnDefinition = "TEXT")
    private String notesComplementaires;

    @Column(name = "type_consultation", length = 80)
    private String typeConsultation;

    @Column(name = "tension_arterielle", length = 30)
    private String tensionArterielle;

    @Column(name = "pouls_bpm")
    private Integer poulsBpm;

    @Column(name = "temperature_c", length = 16)
    private String temperatureC;

    @Column(name = "poids_kg", length = 16)
    private String poidsKg;

    @Column(name = "examen_clinique", columnDefinition = "TEXT")
    private String examenClinique;

    @Column(name = "conduite_a_tenir", columnDefinition = "TEXT")
    private String conduiteATenir;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public DossierMedical getDossierMedical() { return dossierMedical; }
    public void setDossierMedical(DossierMedical dossierMedical) { this.dossierMedical = dossierMedical; }
    public Praticien getPraticien() { return praticien; }
    public void setPraticien(Praticien praticien) { this.praticien = praticien; }
    public RendezVous getRendezVous() { return rendezVous; }
    public void setRendezVous(RendezVous rendezVous) { this.rendezVous = rendezVous; }
    public Instant getDateConsultation() { return dateConsultation; }
    public void setDateConsultation(Instant dateConsultation) { this.dateConsultation = dateConsultation; }
    public String getMotif() { return motif; }
    public void setMotif(String motif) { this.motif = motif; }
    public String getObservations() { return observations; }
    public void setObservations(String observations) { this.observations = observations; }
    public String getDiagnostic() { return diagnostic; }
    public void setDiagnostic(String diagnostic) { this.diagnostic = diagnostic; }
    public String getActesRealises() { return actesRealises; }
    public void setActesRealises(String actesRealises) { this.actesRealises = actesRealises; }
    public String getNotesComplementaires() { return notesComplementaires; }
    public void setNotesComplementaires(String notesComplementaires) { this.notesComplementaires = notesComplementaires; }
    public String getTypeConsultation() { return typeConsultation; }
    public void setTypeConsultation(String typeConsultation) { this.typeConsultation = typeConsultation; }
    public String getTensionArterielle() { return tensionArterielle; }
    public void setTensionArterielle(String tensionArterielle) { this.tensionArterielle = tensionArterielle; }
    public Integer getPoulsBpm() { return poulsBpm; }
    public void setPoulsBpm(Integer poulsBpm) { this.poulsBpm = poulsBpm; }
    public String getTemperatureC() { return temperatureC; }
    public void setTemperatureC(String temperatureC) { this.temperatureC = temperatureC; }
    public String getPoidsKg() { return poidsKg; }
    public void setPoidsKg(String poidsKg) { this.poidsKg = poidsKg; }
    public String getExamenClinique() { return examenClinique; }
    public void setExamenClinique(String examenClinique) { this.examenClinique = examenClinique; }
    public String getConduiteATenir() { return conduiteATenir; }
    public void setConduiteATenir(String conduiteATenir) { this.conduiteATenir = conduiteATenir; }
}
