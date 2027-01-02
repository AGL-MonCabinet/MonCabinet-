package ci.moncabinet.modules.auth.dto;

import ci.moncabinet.modules.auth.domain.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Set;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "L'adresse e-mail est requise")
            @Email(message = "Format d'adresse e-mail invalide")
            String email,
            @NotBlank(message = "Le mot de passe est requis")
            String password,
            String cabinetSlug
    ) {}

    public record RefreshRequest(
            @NotBlank(message = "Le jeton de renouvellement est requis")
            String refreshToken
    ) {}

    public record SendSmsCodeRequest(
            @NotBlank(message = "Le numéro de téléphone est requis")
            String telephone,
            @Email(message = "Format d'adresse e-mail invalide")
            String email
    ) {}

    public record SendSmsCodeResponse(
            String message,
            String statutSms,
            String devCodePreview,
            int expiresInSeconds
    ) {}

    public record PatientSessionRequest(
            @NotBlank(message = "Le numéro de téléphone est requis")
            String telephone,
            @NotBlank(message = "Le code de vérification est requis")
            String code
    ) {}

    public record PatientRegistrationRequest(
            @NotBlank(message = "Le nom est requis") String nom,
            @NotBlank(message = "Le prénom est requis") String prenom,
            @NotBlank(message = "Le numéro de téléphone est requis") String telephone,
            @NotBlank(message = "L'adresse e-mail est requise") @Email(message = "Adresse e-mail invalide") String email,
            @NotBlank(message = "Le code de vérification est requis") String code,
            @AssertTrue(message = "Votre consentement est requis pour créer votre espace patient")
            boolean consentementDonnees
    ) {}

    public record UserProfileDto(
            Long id,
            Long cabinetId,
            String cabinetSlug,
            String cabinetNom,
            String nom,
            String prenom,
            String nomComplet,
            String email,
            String telephone,
            Set<Role> roles,
            Long praticienId,
            Long patientId
    ) {}

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            long expiresInMs,
            UserProfileDto user
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Le mot de passe actuel est requis") String currentPassword,
            @NotBlank(message = "Le nouveau mot de passe est requis")
            @Size(min = 12, message = "Le mot de passe doit contenir au moins 12 caractères.")
            String newPassword
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "L'adresse e-mail est requise") @Email(message = "Format d'adresse e-mail invalide") String email,
            String cabinetSlug
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "L'adresse e-mail est requise") @Email(message = "Format d'adresse e-mail invalide") String email,
            String cabinetSlug,
            @NotBlank(message = "Le code de vérification est requis") String code,
            @NotBlank(message = "Le nouveau mot de passe est requis")
            @Size(min = 12, message = "Le mot de passe doit contenir au moins 12 caractères.")
            String newPassword
    ) {}
}
