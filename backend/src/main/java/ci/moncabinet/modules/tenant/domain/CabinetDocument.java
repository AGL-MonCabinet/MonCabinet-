package ci.moncabinet.modules.tenant.domain;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "cabinet_document")
public class CabinetDocument extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dossier_id", nullable = false)
    private CabinetDossier dossier;

    @Column(name = "code_type", nullable = false, length = 60)
    private String codeType;

    @Column(nullable = false, length = 200)
    private String libelle;

    @Column(length = 255)
    private String description;

    @Column(name = "nom_fichier", length = 255)
    private String nomFichier;

    @Column(name = "taille_label", length = 40)
    private String tailleLabel;

    @Column(name = "storage_path", length = 500)
    private String storagePath;

    @Column(name = "content_type", length = 100)
    private String contentType;

    @Column(name = "taille_octets")
    private Long tailleOctets;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutDocumentDossier statut = StatutDocumentDossier.DEPOSE;

    @Column(length = 255)
    private String commentaire;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public CabinetDossier getDossier() { return dossier; }
    public void setDossier(CabinetDossier dossier) { this.dossier = dossier; }
    public String getCodeType() { return codeType; }
    public void setCodeType(String codeType) { this.codeType = codeType; }
    public String getLibelle() { return libelle; }
    public void setLibelle(String libelle) { this.libelle = libelle; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getNomFichier() { return nomFichier; }
    public void setNomFichier(String nomFichier) { this.nomFichier = nomFichier; }
    public String getTailleLabel() { return tailleLabel; }
    public void setTailleLabel(String tailleLabel) { this.tailleLabel = tailleLabel; }
    public String getStoragePath() { return storagePath; }
    public void setStoragePath(String storagePath) { this.storagePath = storagePath; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public Long getTailleOctets() { return tailleOctets; }
    public void setTailleOctets(Long tailleOctets) { this.tailleOctets = tailleOctets; }
    public StatutDocumentDossier getStatut() { return statut; }
    public void setStatut(StatutDocumentDossier statut) { this.statut = statut; }
    public String getCommentaire() { return commentaire; }
    public void setCommentaire(String commentaire) { this.commentaire = commentaire; }
}
