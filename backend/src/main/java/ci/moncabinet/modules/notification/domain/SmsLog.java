package ci.moncabinet.modules.notification.domain;
import ci.moncabinet.modules.agenda.domain.RendezVous;
import ci.moncabinet.modules.tenant.domain.Cabinet;

import ci.moncabinet.core.common.AuditableEntity;
import ci.moncabinet.modules.notification.domain.StatutSms;
import ci.moncabinet.modules.notification.domain.TypeSms;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "sms_log")
public class SmsLog extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cabinet_id", nullable = false)
    private Cabinet cabinet;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rendez_vous_id")
    private RendezVous rendezVous;

    @Column(name = "destinataire_telephone", nullable = false, length = 40)
    private String destinataireTelephone;

    @Column(name = "destinataire_nom", length = 160)
    private String destinataireNom;

    @Enumerated(EnumType.STRING)
    @Column(name = "type_sms", nullable = false, length = 30)
    private TypeSms typeSms;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String contenu;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutSms statut;

    @Column(length = 80)
    private String passerelle;

    @Column(name = "erreur_message", length = 255)
    private String erreurMessage;

    @Column(name = "sent_at")
    private Instant sentAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Cabinet getCabinet() { return cabinet; }
    public void setCabinet(Cabinet cabinet) { this.cabinet = cabinet; }
    public RendezVous getRendezVous() { return rendezVous; }
    public void setRendezVous(RendezVous rendezVous) { this.rendezVous = rendezVous; }
    public String getDestinataireTelephone() { return destinataireTelephone; }
    public void setDestinataireTelephone(String destinataireTelephone) { this.destinataireTelephone = destinataireTelephone; }
    public String getDestinataireNom() { return destinataireNom; }
    public void setDestinataireNom(String destinataireNom) { this.destinataireNom = destinataireNom; }
    public TypeSms getTypeSms() { return typeSms; }
    public void setTypeSms(TypeSms typeSms) { this.typeSms = typeSms; }
    public String getContenu() { return contenu; }
    public void setContenu(String contenu) { this.contenu = contenu; }
    public StatutSms getStatut() { return statut; }
    public void setStatut(StatutSms statut) { this.statut = statut; }
    public String getPasserelle() { return passerelle; }
    public void setPasserelle(String passerelle) { this.passerelle = passerelle; }
    public String getErreurMessage() { return erreurMessage; }
    public void setErreurMessage(String erreurMessage) { this.erreurMessage = erreurMessage; }
    public Instant getSentAt() { return sentAt; }
    public void setSentAt(Instant sentAt) { this.sentAt = sentAt; }
}
