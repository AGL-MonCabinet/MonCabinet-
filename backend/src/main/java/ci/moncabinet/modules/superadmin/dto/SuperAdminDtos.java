package ci.moncabinet.modules.superadmin.dto;

import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.superadmin.domain.PrioriteTicket;
import ci.moncabinet.modules.superadmin.domain.StatutPlatformPayment;
import ci.moncabinet.modules.superadmin.domain.StatutTicket;
import ci.moncabinet.modules.tenant.domain.StatutAbonnement;
import ci.moncabinet.modules.tenant.domain.StatutDocumentDossier;
import ci.moncabinet.modules.tenant.domain.StatutDossierCabinet;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.CabinetDossierDetailDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public final class SuperAdminDtos {
    private SuperAdminDtos() {}

    public record SuperAdminDashboardDto(
            long etablissementsActifs,
            long dossiersEnAttente,
            long revenusAbonnementsFcfa,
            long ticketsOuverts,
            long totalUtilisateurs,
            List<CabinetDossierDetailDto> dernieresDemandes,
            List<CityCountDto> repartitionParVille
    ) {}

    public record CityCountDto(String ville, long count) {}

    public record EstablishmentRowDto(
            Long cabinetId,
            String slug,
            String nom,
            String typeEtablissement,
            String specialitePrincipale,
            String ville,
            String commune,
            String telephone,
            String email,
            boolean actif,
            String planNom,
            StatutAbonnement abonnementStatut,
            LocalDate dateEcheance,
            long nombrePraticiens,
            long nombrePatients,
            String numeroDossier,
            StatutDossierCabinet dossierStatut
    ) {}

    public record VerificationDecisionRequest(
            @NotNull StatutDossierCabinet statut,
            String motif
    ) {}

    public record DocumentDecisionRequest(
            @NotNull StatutDocumentDossier statut,
            String commentaire
    ) {}

    public record MapProfileSettingsDto(
            Long cabinetId,
            Double latitude,
            Double longitude,
            boolean coordonneesValidees,
            boolean profilPublie,
            boolean actif,
            StatutDossierCabinet dossierStatut
    ) {}

    public record UpdateMapProfileRequest(
            @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
            @NotNull Boolean coordonneesValidees,
            @NotNull Boolean profilPublie
    ) {}

    public record VerificationKpisDto(
            long total,
            long soumis,
            long enVerification,
            long documentsManquants,
            long approuves,
            long rejetes
    ) {}

    public record VerificationOverviewDto(
            VerificationKpisDto kpis,
            List<CabinetDossierDetailDto> dossiers
    ) {}

    public record PlatformUserDto(
            Long id,
            String nomComplet,
            String email,
            String telephone,
            Set<Role> roles,
            Long cabinetId,
            String cabinetNom,
            boolean actif
    ) {}

    public record SubscriptionPlanDto(
            Long id,
            String code,
            String nom,
            Long tarifMensuelFcfa,
            Long tarifAnnuelFcfa,
            Integer maxPraticiens,
            String description,
            String badgeLabel,
            long activeEstablishmentsCount
    ) {}

    public record UpdatePlanRequest(
            @NotBlank String nom,
            @NotNull Long tarifMensuelFcfa,
            @NotNull Long tarifAnnuelFcfa,
            @NotNull Integer maxPraticiens,
            @NotBlank String description
    ) {}

    public record PlatformPaymentDto(
            Long id,
            String reference,
            Long cabinetId,
            String etablissementNom,
            String planNom,
            String moyenPaiement,
            Long montantFcfa,
            StatutPlatformPayment statut,
            Instant dateTransaction
    ) {}

    public record PlatformStatsDto(
            long totalConsultationsPlateforme,
            long patientsUniquesPlateforme,
            long totalEtablissements,
            List<CityCountDto> repartitionVilles,
            List<MonthlyTrendDto> activiteMensuelle
    ) {}

    public record MonthlyTrendDto(
            String mois,
            long consultations,
            long nouveauxCabinets,
            long revenusFcfa
    ) {}

    public record SupportTicketDto(
            Long id,
            String reference,
            Long cabinetId,
            String etablissementNom,
            String sujet,
            String message,
            PrioriteTicket priorite,
            StatutTicket statut,
            String demandeurEmail,
            String reponseAdmin,
            Instant createdAt,
            Instant resolvedAt
    ) {}

    public record ResolveTicketRequest(
            String reponseAdmin
    ) {}

    public record CreatePublicContactRequest(
            @NotBlank String nom,
            @NotBlank String email,
            @NotBlank String message
    ) {}
}
