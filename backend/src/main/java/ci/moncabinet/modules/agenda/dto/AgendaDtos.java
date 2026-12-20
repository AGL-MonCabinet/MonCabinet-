package ci.moncabinet.modules.agenda.dto;

import ci.moncabinet.modules.agenda.domain.SourceReservation;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import ci.moncabinet.modules.agenda.domain.StatutRendezVous;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public final class AgendaDtos {
    private AgendaDtos() {}

    public record DisponibiliteDto(
            Long id,
            Long praticienId,
            String praticienNom,
            LocalDate dateDisponibilite,
            LocalTime heureDebut,
            LocalTime heureFin,
            Integer dureeCreneauMinutes,
            String note
    ) {}

    public record CreateDisponibiliteRequest(
            Long praticienId,
            @NotNull(message = "La date est obligatoire")
            LocalDate dateDisponibilite,
            @NotNull(message = "L'heure de début est obligatoire")
            LocalTime heureDebut,
            @NotNull(message = "L'heure de fin est obligatoire")
            LocalTime heureFin,
            @NotNull @Min(10)
            Integer dureeCreneauMinutes,
            String note
    ) {}

    public record GenerateCreneauxRequest(
            @NotNull Long disponibiliteId,
            @NotNull @Min(1) Integer quota
    ) {}

    public record CreneauDto(
            Long id,
            Long praticienId,
            String praticienNom,
            String praticienCouleur,
            LocalDate dateCreneau,
            LocalTime heureDebut,
            LocalTime heureFin,
            int quota,
            long placesReservees,
            long placesRestantes,
            StatutCreneau statut
    ) {}

    public record UpdateQuotaRequest(
            @NotNull @Min(1) Integer quota,
            StatutCreneau statut
    ) {}

    public record RendezVousDto(
            Long id,
            Long patientId,
            String patientNomComplet,
            String patientTelephone,
            Long praticienId,
            String praticienNomComplet,
            String praticienSpecialite,
            String praticienCouleur,
            Long creneauId,
            Long motifId,
            String motifLibelle,
            LocalDate dateRdv,
            LocalTime heureDebut,
            LocalTime heureFin,
            StatutRendezVous statut,
            SourceReservation source,
            String notes,
            boolean rappelEnvoye,
            Instant arriveA,
            Instant termineA,
            Long factureId
    ) {}

    public record CreateRendezVousRequest(
            @NotNull(message = "Le patient est obligatoire")
            Long patientId,
            @NotNull(message = "Le créneau est obligatoire")
            Long creneauId,
            Long motifId,
            @NotBlank(message = "Le motif est obligatoire")
            String motifLibelle,
            String notes
    ) {}

    public record UpdateRendezVousRequest(
            Long creneauId,
            Long motifId,
            String motifLibelle,
            StatutRendezVous statut,
            String notes
    ) {}
}
