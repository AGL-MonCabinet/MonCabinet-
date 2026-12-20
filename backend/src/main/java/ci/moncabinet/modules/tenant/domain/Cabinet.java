package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "cabinet")
public class Cabinet extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String slug;

    @Column(nullable = false, length = 160)
    private String nom;

    @Column(nullable = false, length = 255)
    private String slogan = "Votre cabinet, mieux organisé.";

    @Column(nullable = false, length = 255)
    private String adresse;

    @Column(nullable = false, length = 100)
    private String commune;

    @Column(nullable = false, length = 40)
    private String telephone;

    @Column(nullable = false, length = 160)
    private String email;

    @Column(nullable = false, length = 255)
    private String horaires;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    private Double latitude;

    private Double longitude;

    @Column(name = "coordonnees_validees", nullable = false)
    private boolean coordonneesValidees;

    @Column(name = "profil_publie", nullable = false)
    private boolean profilPublie;

    @Column(nullable = false)
    private boolean actif = true;

    @Column(name = "type_etablissement", nullable = false, length = 80)
    private String typeEtablissement = "Cabinet médical";

    @Column(name = "specialite_principale", nullable = false, length = 120)
    private String specialitePrincipale = "Médecine générale";

    @Column(nullable = false, length = 80)
    private String ville = "Abidjan";

    @Column(name = "responsable_medico_legal", length = 160)
    private String responsableMedicoLegal;

    @Column(name = "date_creation_etablissement")
    private java.time.LocalDate dateCreationEtablissement;

    @Column(name = "checklist_info_ok", nullable = false)
    private boolean checklistInfoOk = true;

    @Column(name = "checklist_horaires_ok", nullable = false)
    private boolean checklistHorairesOk = true;

    @Column(name = "checklist_equipe_ok", nullable = false)
    private boolean checklistEquipeOk = false;

    @Column(name = "checklist_tarifs_ok", nullable = false)
    private boolean checklistTarifsOk = false;

    @Column(name = "permissions_json", columnDefinition = "TEXT")
    private String permissionsJson;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getSlogan() { return slogan; }
    public void setSlogan(String slogan) { this.slogan = slogan; }
    public String getAdresse() { return adresse; }
    public void setAdresse(String adresse) { this.adresse = adresse; }
    public String getCommune() { return commune; }
    public void setCommune(String commune) { this.commune = commune; }
    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getHoraires() { return horaires; }
    public void setHoraires(String horaires) { this.horaires = horaires; }
    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public boolean isCoordonneesValidees() { return coordonneesValidees; }
    public void setCoordonneesValidees(boolean coordonneesValidees) { this.coordonneesValidees = coordonneesValidees; }
    public boolean isProfilPublie() { return profilPublie; }
    public void setProfilPublie(boolean profilPublie) { this.profilPublie = profilPublie; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
    public String getTypeEtablissement() { return typeEtablissement; }
    public void setTypeEtablissement(String typeEtablissement) { this.typeEtablissement = typeEtablissement; }
    public String getSpecialitePrincipale() { return specialitePrincipale; }
    public void setSpecialitePrincipale(String specialitePrincipale) { this.specialitePrincipale = specialitePrincipale; }
    public String getVille() { return ville; }
    public void setVille(String ville) { this.ville = ville; }
    public String getResponsableMedicoLegal() { return responsableMedicoLegal; }
    public void setResponsableMedicoLegal(String responsableMedicoLegal) { this.responsableMedicoLegal = responsableMedicoLegal; }
    public java.time.LocalDate getDateCreationEtablissement() { return dateCreationEtablissement; }
    public void setDateCreationEtablissement(java.time.LocalDate dateCreationEtablissement) { this.dateCreationEtablissement = dateCreationEtablissement; }
    public boolean isChecklistInfoOk() { return checklistInfoOk; }
    public void setChecklistInfoOk(boolean checklistInfoOk) { this.checklistInfoOk = checklistInfoOk; }
    public boolean isChecklistHorairesOk() { return checklistHorairesOk; }
    public void setChecklistHorairesOk(boolean checklistHorairesOk) { this.checklistHorairesOk = checklistHorairesOk; }
    public boolean isChecklistEquipeOk() { return checklistEquipeOk; }
    public void setChecklistEquipeOk(boolean checklistEquipeOk) { this.checklistEquipeOk = checklistEquipeOk; }
    public boolean isChecklistTarifsOk() { return checklistTarifsOk; }
    public void setChecklistTarifsOk(boolean checklistTarifsOk) { this.checklistTarifsOk = checklistTarifsOk; }
    public String getPermissionsJson() { return permissionsJson; }
    public void setPermissionsJson(String permissionsJson) { this.permissionsJson = permissionsJson; }
}
