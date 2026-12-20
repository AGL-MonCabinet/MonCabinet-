package ci.moncabinet.modules.patient.domain;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.patient.domain.Sexe;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "patient", uniqueConstraints = {
        @UniqueConstraint(name = "uk_patient_cabinet_telephone", columnNames = {"cabinet_id", "telephone"})
})
public class Patient extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @Column(name = "utilisateur_id")
    private Long utilisateurId;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(nullable = false, length = 100)
    private String prenom;

    @Column(nullable = false, length = 40)
    private String telephone;

    @Column(length = 160)
    private String email;

    @Column(name = "date_naissance")
    private LocalDate dateNaissance;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Sexe sexe;

    @Column(length = 255)
    private String adresse;

    @Column(name = "assurance_nom", length = 120)
    private String assuranceNom;

    @Column(name = "assurance_numero", length = 80)
    private String assuranceNumero;

    @Column(name = "rappel_sms_actif", nullable = false)
    private boolean rappelSmsActif = true;

    @Column(name = "consentement_donnees", nullable = false)
    private boolean consentementDonnees = false;

    @Column(name = "consentement_date")
    private Instant consentementDate;

    @Column(nullable = false, length = 30)
    private String statut = "ACTIF";

    @Column(name = "derniere_visite")
    private LocalDate derniereVisite;

    public String getNomComplet() {
        return prenom + " " + nom;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Long getUtilisateurId() { return utilisateurId; }
    public void setUtilisateurId(Long utilisateurId) { this.utilisateurId = utilisateurId; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public LocalDate getDateNaissance() { return dateNaissance; }
    public void setDateNaissance(LocalDate dateNaissance) { this.dateNaissance = dateNaissance; }
    public Sexe getSexe() { return sexe; }
    public void setSexe(Sexe sexe) { this.sexe = sexe; }
    public String getAdresse() { return adresse; }
    public void setAdresse(String adresse) { this.adresse = adresse; }
    public String getAssuranceNom() { return assuranceNom; }
    public void setAssuranceNom(String assuranceNom) { this.assuranceNom = assuranceNom; }
    public String getAssuranceNumero() { return assuranceNumero; }
    public void setAssuranceNumero(String assuranceNumero) { this.assuranceNumero = assuranceNumero; }
    public boolean isRappelSmsActif() { return rappelSmsActif; }
    public void setRappelSmsActif(boolean rappelSmsActif) { this.rappelSmsActif = rappelSmsActif; }
    public boolean isConsentementDonnees() { return consentementDonnees; }
    public void setConsentementDonnees(boolean consentementDonnees) { this.consentementDonnees = consentementDonnees; }
    public Instant getConsentementDate() { return consentementDate; }
    public void setConsentementDate(Instant consentementDate) { this.consentementDate = consentementDate; }
    public String getStatut() { return statut; }
    public void setStatut(String statut) { this.statut = statut; }
    public LocalDate getDerniereVisite() { return derniereVisite; }
    public void setDerniereVisite(LocalDate derniereVisite) { this.derniereVisite = derniereVisite; }
}
