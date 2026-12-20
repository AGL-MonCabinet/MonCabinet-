package ci.moncabinet.modules.billing.dto;

import ci.moncabinet.modules.billing.domain.ModePaiement;
import ci.moncabinet.modules.billing.domain.StatutFacture;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class BillingDtos {
    private BillingDtos() {}

    public record LigneFactureDto(
            Long id,
            String libelle,
            Integer quantite,
            Long prixUnitaireFcfa,
            Long montantLigneFcfa
    ) {}

    public record LigneFactureRequest(
            @NotBlank String libelle,
            @NotNull @Min(1) Integer quantite,
            @NotNull @Min(0) Long prixUnitaireFcfa
    ) {}

    public record PaiementDto(
            Long id,
            Long factureId,
            String numeroFacture,
            String patientNomComplet,
            Long montantFcfa,
            ModePaiement modePaiement,
            String referenceTransaction,
            Instant datePaiement,
            String enregistreParNom,
            String notes
    ) {}

    public record FactureDto(
            Long id,
            String numeroFacture,
            Long patientId,
            String patientNomComplet,
            String patientTelephone,
            Long rendezVousId,
            LocalDate dateEmission,
            LocalDate dateEcheance,
            Long montantBrutFcfa,
            String couvertureAssuranceLibelle,
            Integer tauxCouverturePct,
            Long montantCouvertureFcfa,
            Long montantTotalFcfa,
            Long montantPayeFcfa,
            Long resteAPayerFcfa,
            StatutFacture statut,
            String notes,
            List<LigneFactureDto> lignes,
            List<PaiementDto> paiements
    ) {}

    public record CreateFactureRequest(
            @NotNull Long patientId,
            Long rendezVousId,
            LocalDate dateEcheance,
            String notes,
            String couvertureAssuranceLibelle,
            Integer tauxCouverturePct,
            @NotEmpty @Valid List<LigneFactureRequest> lignes
    ) {}

    public record RecordPaiementRequest(
            @NotNull @Min(1) Long montantFcfa,
            @NotNull ModePaiement modePaiement,
            String referenceTransaction,
            String notes
    ) {}

    public record CaisseJourSummaryDto(
            LocalDate date,
            long totalEncaisseFcfa,
            long totalEspecesFcfa,
            long totalOrangeMoneyFcfa,
            long totalMtnMomoFcfa,
            long totalWaveFcfa,
            long totalCarteBancaireFcfa,
            int nombrePaiements,
            long facturesRestantesCount,
            long facturesRestantesMontantFcfa,
            boolean journeeCloturee,
            ClotureJourneeDto cloture,
            List<PaiementDto> paiementsDuJour
    ) {}

    public record CloseCaisseRequest(
            Long especesCompteesFcfa,
            String notesCloture
    ) {}

    public record ClotureJourneeDto(
            Long id,
            LocalDate dateCloture,
            Long totalEspecesFcfa,
            Long totalOrangeMoneyFcfa,
            Long totalMtnMomoFcfa,
            Long totalWaveFcfa,
            Long totalCarteBancaireFcfa,
            Long totalGeneralFcfa,
            Integer nombrePaiements,
            Long especesCompteesFcfa,
            Long ecartFcfa,
            String notesCloture,
            String clotureParNom,
            boolean verrouillee,
            String motifReouverture,
            String reouverteParNom,
            Instant dateReouverture,
            Instant createdAt
    ) {}

    public record ReouvrirJourneeRequest(
            @NotBlank(message = "Un motif est obligatoire pour rouvrir une journée clôturée")
            String motif
    ) {}
}
