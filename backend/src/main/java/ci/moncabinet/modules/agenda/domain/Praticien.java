package ci.moncabinet.modules.agenda.domain;
import ci.moncabinet.modules.auth.domain.Utilisateur;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "praticien")
public class Praticien extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "utilisateur_id", unique = true)
    private Utilisateur utilisateur;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(nullable = false, length = 100)
    private String prenom;

    @Column(nullable = false, length = 120)
    private String specialite;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "numero_ordre", length = 80)
    private String numeroOrdre;

    @Column(name = "tarif_consultation_fcfa", nullable = false)
    private Long tarifConsultationFcfa = 15000L;

    @Column(name = "couleur_agenda", nullable = false, length = 20)
    private String couleurAgenda = "#087F63";

    @Column(nullable = false)
    private boolean actif = true;

    public String getNomComplet() {
        return prenom + " " + nom;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Utilisateur getUtilisateur() { return utilisateur; }
    public void setUtilisateur(Utilisateur utilisateur) { this.utilisateur = utilisateur; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }
    public String getSpecialite() { return specialite; }
    public void setSpecialite(String specialite) { this.specialite = specialite; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getNumeroOrdre() { return numeroOrdre; }
    public void setNumeroOrdre(String numeroOrdre) { this.numeroOrdre = numeroOrdre; }
    public Long getTarifConsultationFcfa() { return tarifConsultationFcfa; }
    public void setTarifConsultationFcfa(Long tarifConsultationFcfa) { this.tarifConsultationFcfa = tarifConsultationFcfa; }
    public String getCouleurAgenda() { return couleurAgenda; }
    public void setCouleurAgenda(String couleurAgenda) { this.couleurAgenda = couleurAgenda; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
}
