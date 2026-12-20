package ci.moncabinet.modules.agenda.domain;
import ci.moncabinet.modules.patient.domain.Patient;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.agenda.domain.SourceReservation;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "rendez_vous")
public class RendezVous extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "praticien_id", nullable = false)
    private Praticien praticien;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creneau_id", nullable = false)
    private Creneau creneau;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "motif_id")
    private MotifConsultation motif;

    @Column(name = "motif_libelle", nullable = false, length = 200)
    private String motifLibelle;

    @Column(name = "date_rdv", nullable = false)
    private LocalDate dateRdv;

    @Column(name = "heure_debut", nullable = false)
    private LocalTime heureDebut;

    @Column(name = "heure_fin", nullable = false)
    private LocalTime heureFin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutRendezVous statut = StatutRendezVous.PLANIFIE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SourceReservation source = SourceReservation.EN_LIGNE;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "rappel_envoye", nullable = false)
    private boolean rappelEnvoye = false;

    @Column(name = "arrive_a")
    private Instant arriveA;

    @Column(name = "termine_a")
    private Instant termineA;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }
    public Praticien getPraticien() { return praticien; }
    public void setPraticien(Praticien praticien) { this.praticien = praticien; }
    public Creneau getCreneau() { return creneau; }
    public void setCreneau(Creneau creneau) { this.creneau = creneau; }
    public MotifConsultation getMotif() { return motif; }
    public void setMotif(MotifConsultation motif) { this.motif = motif; }
    public String getMotifLibelle() { return motifLibelle; }
    public void setMotifLibelle(String motifLibelle) { this.motifLibelle = motifLibelle; }
    public LocalDate getDateRdv() { return dateRdv; }
    public void setDateRdv(LocalDate dateRdv) { this.dateRdv = dateRdv; }
    public LocalTime getHeureDebut() { return heureDebut; }
    public void setHeureDebut(LocalTime heureDebut) { this.heureDebut = heureDebut; }
    public LocalTime getHeureFin() { return heureFin; }
    public void setHeureFin(LocalTime heureFin) { this.heureFin = heureFin; }
    public StatutRendezVous getStatut() { return statut; }
    public void setStatut(StatutRendezVous statut) { this.statut = statut; }
    public SourceReservation getSource() { return source; }
    public void setSource(SourceReservation source) { this.source = source; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public boolean isRappelEnvoye() { return rappelEnvoye; }
    public void setRappelEnvoye(boolean rappelEnvoye) { this.rappelEnvoye = rappelEnvoye; }
    public Instant getArriveA() { return arriveA; }
    public void setArriveA(Instant arriveA) { this.arriveA = arriveA; }
    public Instant getTermineA() { return termineA; }
    public void setTermineA(Instant termineA) { this.termineA = termineA; }
}
