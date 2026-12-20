package ci.moncabinet.modules.medical.domain;
import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.medical.domain.ActionAudit;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "acces_dossier")
public class AccesDossier extends AuditableEntity {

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
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id", nullable = false)
    private Utilisateur utilisateur;

    @Column(name = "utilisateur_nom", nullable = false, length = 160)
    private String utilisateurNom;

    @Column(name = "utilisateur_roles", nullable = false, length = 120)
    private String utilisateurRoles;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ActionAudit action;

    @Column(length = 255)
    private String details;

    @Column(name = "date_acces", nullable = false)
    private Instant dateAcces = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public DossierMedical getDossierMedical() { return dossierMedical; }
    public void setDossierMedical(DossierMedical dossierMedical) { this.dossierMedical = dossierMedical; }
    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }
    public Utilisateur getUtilisateur() { return utilisateur; }
    public void setUtilisateur(Utilisateur utilisateur) { this.utilisateur = utilisateur; }
    public String getUtilisateurNom() { return utilisateurNom; }
    public void setUtilisateurNom(String utilisateurNom) { this.utilisateurNom = utilisateurNom; }
    public String getUtilisateurRoles() { return utilisateurRoles; }
    public void setUtilisateurRoles(String utilisateurRoles) { this.utilisateurRoles = utilisateurRoles; }
    public ActionAudit getAction() { return action; }
    public void setAction(ActionAudit action) { this.action = action; }
    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }
    public Instant getDateAcces() { return dateAcces; }
    public void setDateAcces(Instant dateAcces) { this.dateAcces = dateAcces; }
}
