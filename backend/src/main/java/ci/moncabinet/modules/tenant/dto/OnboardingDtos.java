package ci.moncabinet.modules.tenant.dto;

import ci.moncabinet.modules.tenant.domain.StatutDocumentDossier;
import ci.moncabinet.modules.tenant.domain.StatutDossierCabinet;
import ci.moncabinet.modules.tenant.domain.TypePromoteur;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class OnboardingDtos {
    private OnboardingDtos() {}

    public record DocumentUploadItem(
            @NotBlank String codeType,
            @NotBlank String libelle,
            String description,
            @NotBlank String nomFichier,
            String tailleLabel
    ) {}

    public record CabinetRegistrationRequest(
            // Step 1: Responsable identity (no account credentials)
            @NotBlank String responsableNom,
            @NotBlank String responsablePrenom,
            @NotBlank @Email String responsableEmail,
            @NotBlank String responsableTelephone,
            // Step 2: Cabinet info
            @NotBlank String cabinetNom,
            @NotBlank String typeEtablissement,
            @NotBlank String specialitePrincipale,
            @NotBlank String adresse,
            @NotBlank String commune,
            @NotBlank String ville,
            @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
            @NotBlank String telephonePro,
            @NotBlank @Email String emailPro,
            String responsableMedicoLegal,
            LocalDate dateCreationEtablissement,
            String horaires,
            // Step 3: Legal promoter
            @NotNull TypePromoteur typePromoteur,
            String raisonSociale,
            String formeJuridique,
            String numeroRccm,
            String numeroDfe,
            String representantLegal,
            String promoteurNom,
            String promoteurTelephone,
            String promoteurCni,
            String numeroOrdre,
            Boolean cguAcceptees,
            // Step 4: Documents
            List<DocumentUploadItem> documents
    ) {}

    public record CabinetDocumentDto(
            Long id,
            String codeType,
            String libelle,
            String description,
            String nomFichier,
            String tailleLabel,
            String contentType,
            boolean fichierDisponible,
            StatutDocumentDossier statut,
            String commentaire
    ) {}

    public record CabinetDossierHistoryDto(
            Long id,
            String evenement,
            String auteur,
            String details,
            Instant dateEvenement
    ) {}

    public record CabinetDossierDetailDto(
            Long id,
            Long cabinetId,
            String cabinetSlug,
            String cabinetNom,
            String typeEtablissement,
            String specialitePrincipale,
            String adresse,
            String commune,
            String ville,
            String telephonePro,
            String emailPro,
            String horaires,
            LocalDate dateCreationEtablissement,
            String responsableMedicoLegal,
            String numeroDossier,
            StatutDossierCabinet statut,
            TypePromoteur typePromoteur,
            String raisonSociale,
            String formeJuridique,
            String numeroRccm,
            String numeroDfe,
            String representantLegal,
            String promoteurNom,
            String promoteurTelephone,
            String promoteurEmail,
            String promoteurCni,
            String numeroOrdre,
            boolean cguAcceptees,
            Instant cguAccepteesLe,
            boolean passwordAccountActivated,
            String motifDecision,
            String verifiePar,
            Instant dateSoumission,
            Instant dateDecision,
            List<CabinetDocumentDto> documents,
            List<CabinetDossierHistoryDto> history
    ) {}

    public record ReviewDocumentRequest(
            @NotNull StatutDocumentDossier statut,
            String commentaire
    ) {}

    public record ReplaceDocumentRequest(
            @NotBlank String nomFichier,
            String tailleLabel
    ) {}

    public record CabinetActivationRequest(
            @NotBlank String numeroDossier,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 12, message = "Le mot de passe doit contenir au moins 12 caractères.") String password,
            String activationToken
    ) {}

    public record OnboardingChecklistDto(
            boolean infoOk,
            boolean horairesOk,
            boolean equipeOk,
            boolean tarifsOk,
            int completedCount,
            int totalCount
    ) {}

    public record UpdateChecklistRequest(
            boolean infoOk,
            boolean horairesOk,
            boolean equipeOk,
            boolean tarifsOk
    ) {}

    public record RolePermissionRow(
            String key,
            String label,
            boolean admin,
            boolean praticien,
            boolean secretaire,
            boolean caissiere
    ) {}

    public record RolePermissionsMatrixDto(
            List<RolePermissionRow> rows
    ) {}
}
