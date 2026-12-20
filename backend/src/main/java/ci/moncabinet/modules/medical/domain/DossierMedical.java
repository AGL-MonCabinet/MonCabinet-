package ci.moncabinet.modules.medical.domain;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "dossier_medical")
public class DossierMedical extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false, unique = true)
    private Patient patient;

    @Column(name = "groupe_sanguin", length = 15)
    private String groupeSanguin;

    @Column(columnDefinition = "TEXT")
    private String antecedents;

    @Column(columnDefinition = "TEXT")
    private String allergies;

    @Column(name = "notes_generales", columnDefinition = "TEXT")
    private String notesGenerales;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }
    public String getGroupeSanguin() { return groupeSanguin; }
    public void setGroupeSanguin(String groupeSanguin) { this.groupeSanguin = groupeSanguin; }
    public String getAntecedents() { return antecedents; }
    public void setAntecedents(String antecedents) { this.antecedents = antecedents; }
    public String getAllergies() { return allergies; }
    public void setAllergies(String allergies) { this.allergies = allergies; }
    public String getNotesGenerales() { return notesGenerales; }
    public void setNotesGenerales(String notesGenerales) { this.notesGenerales = notesGenerales; }
}
