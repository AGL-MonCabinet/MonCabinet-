package ci.moncabinet.modules.medical.domain;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.agenda.domain.Praticien;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.tenant.domain.Cabinet;
import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "document_medical")
public class DocumentMedical extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "praticien_id")
    private Praticien praticien;

    @Column(nullable = false, length = 200)
    private String titre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private CategorieDocumentMedical categorie = CategorieDocumentMedical.BIOLOGIE;

    @Column(name = "nom_fichier", nullable = false, length = 255)
    private String nomFichier;

    @Column(name = "taille_label", nullable = false, length = 40)
    private String tailleLabel = "PDF (1,0 Mo)";

    @Column(columnDefinition = "TEXT")
    private String resume;

    @Column(name = "date_document", nullable = false)
    private LocalDate dateDocument = LocalDate.now();

    @Column(name = "storage_key", length = 255)
    private String storageKey;

    @Column(name = "content_type", length = 100)
    private String contentType;

    @Column(name = "taille_octets")
    private Long tailleOctets;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }
    public Praticien getPraticien() { return praticien; }
    public void setPraticien(Praticien praticien) { this.praticien = praticien; }
    public String getTitre() { return titre; }
    public void setTitre(String titre) { this.titre = titre; }
    public CategorieDocumentMedical getCategorie() { return categorie; }
    public void setCategorie(CategorieDocumentMedical categorie) { this.categorie = categorie; }
    public String getNomFichier() { return nomFichier; }
    public void setNomFichier(String nomFichier) { this.nomFichier = nomFichier; }
    public String getTailleLabel() { return tailleLabel; }
    public void setTailleLabel(String tailleLabel) { this.tailleLabel = tailleLabel; }
    public String getResume() { return resume; }
    public void setResume(String resume) { this.resume = resume; }
    public LocalDate getDateDocument() { return dateDocument; }
    public void setDateDocument(LocalDate dateDocument) { this.dateDocument = dateDocument; }
    public String getStorageKey() { return storageKey; }
    public void setStorageKey(String storageKey) { this.storageKey = storageKey; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public Long getTailleOctets() { return tailleOctets; }
    public void setTailleOctets(Long tailleOctets) { this.tailleOctets = tailleOctets; }
}
