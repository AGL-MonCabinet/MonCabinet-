package ci.moncabinet.modules.tenant.dto;
import ci.moncabinet.modules.agenda.dto.AgendaDtos;

import ci.moncabinet.modules.auth.domain.Role;
import ci.moncabinet.modules.tenant.domain.StatutAbonnement;
import ci.moncabinet.modules.notification.domain.StatutSms;
import ci.moncabinet.modules.notification.domain.TypeSms;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public final class AdminDashboardDtos {
    private AdminDashboardDtos() {}

    public record KpiMetric(
            long value,
            String formattedValue,
            double deltaPercent,
            String subtitle
    ) {}

    public record ChartPointDto(
            String label,
            long value,
            long secondaryValue
    ) {}

    public record PraticienShareDto(
            String praticienNom,
            String specialite,
            String couleur,
            long consultations
    ) {}

    public record PaymentMethodShareDto(
            String mode,
            String label,
            long montantFcfa,
            long count
    ) {}

    public record ActivityItemDto(
            String type,
            String titre,
            String description,
            Instant timestamp
    ) {}

    public record DashboardOverviewDto(
            String period,
            String cabinetNom,
            StatutAbonnement abonnementStatut,
            long joursRestantsAbonnement,
            KpiMetric rdvAujourdHui,
            KpiMetric patientsRecus,
            KpiMetric patientsEnAttente,
            KpiMetric chiffreAffairesJour,
            KpiMetric facturesImpayees,
            KpiMetric tauxAbsence,
            List<ChartPointDto> evolutionCa,
            List<ChartPointDto> consultationsParJour,
            List<PraticienShareDto> repartitionPraticiens,
            List<PaymentMethodShareDto> repartitionPaiements,
            List<ChartPointDto> presenceVsAbsence,
            List<ActivityItemDto> activiteRecente,
            List<AgendaDtos.RendezVousDto> prochainsRendezVous
    ) {}

    public record UpdateCabinetRequest(
            @NotBlank String nom,
            @NotBlank String slogan,
            @NotBlank String adresse,
            @NotBlank String commune,
            @NotBlank String telephone,
            @NotBlank @Email String email,
            @NotBlank String horaires,
            String logoUrl
    ) {}

    public record StaffAccountDto(
            Long id,
            String nom,
            String prenom,
            String nomComplet,
            String email,
            String telephone,
            Set<Role> roles,
            boolean actif,
            Long praticienId,
            String specialite,
            Long tarifConsultationFcfa
    ) {}

    public record CreateStaffRequest(
            @NotBlank String nom,
            @NotBlank String prenom,
            @NotBlank @Email String email,
            @NotBlank String telephone,
            @NotBlank String password,
            @NotEmpty Set<Role> roles,
            String specialite,
            String numeroOrdre,
            Long tarifConsultationFcfa,
            String couleurAgenda
    ) {}

    public record UpdateStaffRequest(
            @NotBlank String nom,
            @NotBlank String prenom,
            @NotBlank String telephone,
            @NotEmpty Set<Role> roles,
            boolean actif,
            String specialite,
            String numeroOrdre,
            Long tarifConsultationFcfa,
            String couleurAgenda
    ) {}

    public record ResetPasswordRequest(
            @NotBlank String newPassword
    ) {}

    public record SaveMotifRequest(
            @NotBlank String libelle,
            @NotNull @Min(10) Integer dureeMinutes,
            @NotNull @Min(0) Long tarifFcfa,
            boolean actif
    ) {}

    public record SaveTarifActeRequest(
            @NotBlank String code,
            @NotBlank String libelle,
            @NotNull @Min(0) Long tarifFcfa,
            boolean actif
    ) {}

    public record RenouvellementDto(
            Long id,
            Long montantFcfa,
            Integer dureeMois,
            LocalDate dateRenouvellement,
            String enregistreParNom,
            String reference
    ) {}

    public record AbonnementDetailDto(
            Long id,
            StatutAbonnement statut,
            Long tarifAnnuelFcfa,
            LocalDate dateDebut,
            LocalDate dateFinEssai,
            LocalDate dateEcheance,
            long joursRestants,
            boolean lectureSeule,
            List<RenouvellementDto> renouvellements
    ) {}

    public record RenewAbonnementRequest(
            @NotNull @Min(1) Integer dureeMois,
            @NotNull @Min(0) Long montantFcfa,
            String reference
    ) {}

    public record SmsLogDto(
            Long id,
            Long rendezVousId,
            String destinataireTelephone,
            String destinataireNom,
            TypeSms typeSms,
            String contenu,
            StatutSms statut,
            String passerelle,
            String erreurMessage,
            Instant sentAt,
            Instant createdAt
    ) {}
}
