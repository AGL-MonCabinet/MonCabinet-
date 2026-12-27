package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cabinet_dossier")
public class CabinetDossier extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @Column(name = "numero_dossier", nullable = false, unique = true, length = 40)
    private String numeroDossier;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private StatutDossierCabinet statut = StatutDossierCabinet.SOUMIS;

    @Enumerated(EnumType.STRING)
    @Column(name = "type_promoteur", nullable = false, length = 20)
    private TypePromoteur typePromoteur = TypePromoteur.MORALE;

    @Column(name = "raison_sociale", length = 180)
    private String raisonSociale;

    @Column(name = "forme_juridique", length = 40)
    private String formeJuridique;

    @Column(name = "numero_rccm", length = 80)
    private String numeroRccm;

    @Column(name = "numero_dfe", length = 80)
    private String numeroDfe;

    @Column(name = "representant_legal", length = 160)
    private String representantLegal;

    @Column(name = "promoteur_nom", length = 160)
    private String promoteurNom;

    @Column(name = "promoteur_telephone", length = 40)
    private String promoteurTelephone;

    @Column(name = "promoteur_email", length = 160)
    private String promoteurEmail;

    @Column(name = "promoteur_cni", length = 80)
    private String promoteurCni;

    @Column(name = "numero_ordre", length = 80)
    private String numeroOrdre;

    @Column(name = "cgu_acceptees", nullable = false)
    private boolean cguAcceptees = false;

    @Column(name = "cgu_acceptees_le")
    private Instant cguAccepteesLe;

    @Column(name = "activation_token", length = 120)
    private String activationToken;

    @Column(name = "motif_decision", columnDefinition = "TEXT")
    private String motifDecision;

    @Column(name = "verifie_par", length = 160)
    private String verifiePar;

    @Column(name = "date_soumission", nullable = false)
    private Instant dateSoumission = Instant.now();

    @Column(name = "date_decision")
    private Instant dateDecision;

    @OneToMany(mappedBy = "dossier", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CabinetDocument> documents = new ArrayList<>();

    @OneToMany(mappedBy = "dossier", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("dateEvenement DESC")
    private List<CabinetDossierHistory> history = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public String getNumeroDossier() { return numeroDossier; }
    public void setNumeroDossier(String numeroDossier) { this.numeroDossier = numeroDossier; }
    public StatutDossierCabinet getStatut() { return statut; }
    public void setStatut(StatutDossierCabinet statut) { this.statut = statut; }
    public TypePromoteur getTypePromoteur() { return typePromoteur; }
    public void setTypePromoteur(TypePromoteur typePromoteur) { this.typePromoteur = typePromoteur; }
    public String getRaisonSociale() { return raisonSociale; }
    public void setRaisonSociale(String raisonSociale) { this.raisonSociale = raisonSociale; }
    public String getFormeJuridique() { return formeJuridique; }
    public void setFormeJuridique(String formeJuridique) { this.formeJuridique = formeJuridique; }
    public String getNumeroRccm() { return numeroRccm; }
    public void setNumeroRccm(String numeroRccm) { this.numeroRccm = numeroRccm; }
    public String getNumeroDfe() { return numeroDfe; }
    public void setNumeroDfe(String numeroDfe) { this.numeroDfe = numeroDfe; }
    public String getRepresentantLegal() { return representantLegal; }
    public void setRepresentantLegal(String representantLegal) { this.representantLegal = representantLegal; }
    public String getPromoteurNom() { return promoteurNom; }
    public void setPromoteurNom(String promoteurNom) { this.promoteurNom = promoteurNom; }
    public String getPromoteurTelephone() { return promoteurTelephone; }
    public void setPromoteurTelephone(String promoteurTelephone) { this.promoteurTelephone = promoteurTelephone; }
    public String getPromoteurEmail() { return promoteurEmail; }
    public void setPromoteurEmail(String promoteurEmail) { this.promoteurEmail = promoteurEmail; }
    public String getPromoteurCni() { return promoteurCni; }
    public void setPromoteurCni(String promoteurCni) { this.promoteurCni = promoteurCni; }
    public String getNumeroOrdre() { return numeroOrdre; }
    public void setNumeroOrdre(String numeroOrdre) { this.numeroOrdre = numeroOrdre; }
    public boolean isCguAcceptees() { return cguAcceptees; }
    public void setCguAcceptees(boolean cguAcceptees) { this.cguAcceptees = cguAcceptees; }
    public Instant getCguAccepteesLe() { return cguAccepteesLe; }
    public void setCguAccepteesLe(Instant cguAccepteesLe) { this.cguAccepteesLe = cguAccepteesLe; }
    public String getActivationToken() { return activationToken; }
    public void setActivationToken(String activationToken) { this.activationToken = activationToken; }
    public String getMotifDecision() { return motifDecision; }
    public void setMotifDecision(String motifDecision) { this.motifDecision = motifDecision; }
    public String getVerifiePar() { return verifiePar; }
    public void setVerifiePar(String verifiePar) { this.verifiePar = verifiePar; }
    public Instant getDateSoumission() { return dateSoumission; }
    public void setDateSoumission(Instant dateSoumission) { this.dateSoumission = dateSoumission; }
    public Instant getDateDecision() { return dateDecision; }
    public void setDateDecision(Instant dateDecision) { this.dateDecision = dateDecision; }
    public List<CabinetDocument> getDocuments() { return documents; }
    public void setDocuments(List<CabinetDocument> documents) { this.documents = documents; }
    public List<CabinetDossierHistory> getHistory() { return history; }
    public void setHistory(List<CabinetDossierHistory> history) { this.history = history; }
}
