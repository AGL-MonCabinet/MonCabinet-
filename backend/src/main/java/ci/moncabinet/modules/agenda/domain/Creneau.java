package ci.moncabinet.modules.agenda.domain;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "creneau")
public class Creneau extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "praticien_id", nullable = false)
    private Praticien praticien;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "disponibilite_id")
    private Disponibilite disponibilite;

    @Column(name = "date_creneau", nullable = false)
    private LocalDate dateCreneau;

    @Column(name = "heure_debut", nullable = false)
    private LocalTime heureDebut;

    @Column(name = "heure_fin", nullable = false)
    private LocalTime heureFin;

    @Column(nullable = false)
    private Integer quota = 1;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutCreneau statut = StatutCreneau.OUVERT;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Praticien getPraticien() { return praticien; }
    public void setPraticien(Praticien praticien) { this.praticien = praticien; }
    public Disponibilite getDisponibilite() { return disponibilite; }
    public void setDisponibilite(Disponibilite disponibilite) { this.disponibilite = disponibilite; }
    public LocalDate getDateCreneau() { return dateCreneau; }
    public void setDateCreneau(LocalDate dateCreneau) { this.dateCreneau = dateCreneau; }
    public LocalTime getHeureDebut() { return heureDebut; }
    public void setHeureDebut(LocalTime heureDebut) { this.heureDebut = heureDebut; }
    public LocalTime getHeureFin() { return heureFin; }
    public void setHeureFin(LocalTime heureFin) { this.heureFin = heureFin; }
    public Integer getQuota() { return quota; }
    public void setQuota(Integer quota) { this.quota = quota; }
    public StatutCreneau getStatut() { return statut; }
    public void setStatut(StatutCreneau statut) { this.statut = statut; }
}
