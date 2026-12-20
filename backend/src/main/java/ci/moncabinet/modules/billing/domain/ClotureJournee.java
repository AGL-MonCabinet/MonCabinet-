package ci.moncabinet.modules.billing.domain;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "cloture_journee", uniqueConstraints = {
        @UniqueConstraint(name = "uk_cloture_cabinet_date", columnNames = {"cabinet_id", "date_cloture"})
})
public class ClotureJournee extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @Column(name = "date_cloture", nullable = false)
    private LocalDate dateCloture;

    @Column(name = "total_especes_fcfa", nullable = false)
    private Long totalEspecesFcfa = 0L;

    @Column(name = "total_orange_money_fcfa", nullable = false)
    private Long totalOrangeMoneyFcfa = 0L;

    @Column(name = "total_mtn_momo_fcfa", nullable = false)
    private Long totalMtnMomoFcfa = 0L;

    @Column(name = "total_wave_fcfa", nullable = false)
    private Long totalWaveFcfa = 0L;

    @Column(name = "total_carte_bancaire_fcfa", nullable = false)
    private Long totalCarteBancaireFcfa = 0L;

    @Column(name = "total_general_fcfa", nullable = false)
    private Long totalGeneralFcfa = 0L;

    @Column(name = "nombre_paiements", nullable = false)
    private Integer nombrePaiements = 0;

    @Column(name = "cloture_par_id")
    private Long clotureParId;

    @Column(name = "cloture_par_nom", nullable = false, length = 160)
    private String clotureParNom;

    @Column(nullable = false)
    private boolean verrouillee = true;

    @Column(name = "motif_reouverture", length = 255)
    private String motifReouverture;

    @Column(name = "reouverte_par_nom", length = 160)
    private String reouverteParNom;

    @Column(name = "date_reouverture")
    private Instant dateReouverture;

    @Column(name = "especes_comptees_fcfa")
    private Long especesCompteesFcfa;

    @Column(name = "ecart_fcfa", nullable = false)
    private Long ecartFcfa = 0L;

    @Column(name = "notes_cloture", length = 255)
    private String notesCloture;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public LocalDate getDateCloture() { return dateCloture; }
    public void setDateCloture(LocalDate dateCloture) { this.dateCloture = dateCloture; }
    public Long getTotalEspecesFcfa() { return totalEspecesFcfa; }
    public void setTotalEspecesFcfa(Long totalEspecesFcfa) { this.totalEspecesFcfa = totalEspecesFcfa; }
    public Long getTotalOrangeMoneyFcfa() { return totalOrangeMoneyFcfa; }
    public void setTotalOrangeMoneyFcfa(Long totalOrangeMoneyFcfa) { this.totalOrangeMoneyFcfa = totalOrangeMoneyFcfa; }
    public Long getTotalMtnMomoFcfa() { return totalMtnMomoFcfa; }
    public void setTotalMtnMomoFcfa(Long totalMtnMomoFcfa) { this.totalMtnMomoFcfa = totalMtnMomoFcfa; }
    public Long getTotalWaveFcfa() { return totalWaveFcfa; }
    public void setTotalWaveFcfa(Long totalWaveFcfa) { this.totalWaveFcfa = totalWaveFcfa; }
    public Long getTotalCarteBancaireFcfa() { return totalCarteBancaireFcfa; }
    public void setTotalCarteBancaireFcfa(Long totalCarteBancaireFcfa) { this.totalCarteBancaireFcfa = totalCarteBancaireFcfa; }
    public Long getTotalGeneralFcfa() { return totalGeneralFcfa; }
    public void setTotalGeneralFcfa(Long totalGeneralFcfa) { this.totalGeneralFcfa = totalGeneralFcfa; }
    public Integer getNombrePaiements() { return nombrePaiements; }
    public void setNombrePaiements(Integer nombrePaiements) { this.nombrePaiements = nombrePaiements; }
    public Long getClotureParId() { return clotureParId; }
    public void setClotureParId(Long clotureParId) { this.clotureParId = clotureParId; }
    public String getClotureParNom() { return clotureParNom; }
    public void setClotureParNom(String clotureParNom) { this.clotureParNom = clotureParNom; }
    public boolean isVerrouillee() { return verrouillee; }
    public void setVerrouillee(boolean verrouillee) { this.verrouillee = verrouillee; }
    public String getMotifReouverture() { return motifReouverture; }
    public void setMotifReouverture(String motifReouverture) { this.motifReouverture = motifReouverture; }
    public String getReouverteParNom() { return reouverteParNom; }
    public void setReouverteParNom(String reouverteParNom) { this.reouverteParNom = reouverteParNom; }
    public Instant getDateReouverture() { return dateReouverture; }
    public void setDateReouverture(Instant dateReouverture) { this.dateReouverture = dateReouverture; }
    public Long getEspecesCompteesFcfa() { return especesCompteesFcfa; }
    public void setEspecesCompteesFcfa(Long especesCompteesFcfa) { this.especesCompteesFcfa = especesCompteesFcfa; }
    public Long getEcartFcfa() { return ecartFcfa; }
    public void setEcartFcfa(Long ecartFcfa) { this.ecartFcfa = ecartFcfa; }
    public String getNotesCloture() { return notesCloture; }
    public void setNotesCloture(String notesCloture) { this.notesCloture = notesCloture; }
}
