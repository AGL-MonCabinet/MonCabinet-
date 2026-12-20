package ci.moncabinet.modules.patient.dto;
import ci.moncabinet.modules.agenda.dto.AgendaDtos;

import ci.moncabinet.modules.medical.domain.ActionAudit;
import ci.moncabinet.modules.patient.domain.Sexe;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class PatientDtos {
    private PatientDtos() {}

    public record PatientDto(
            Long id,
            String nom,
            String prenom,
            String nomComplet,
            String telephone,
            String email,
            LocalDate dateNaissance,
            Sexe sexe,
            String adresse,
            String assuranceNom,
            String assuranceNumero,
            boolean rappelSmsActif,
            boolean consentementDonnees,
            String statut,
            LocalDate derniereVisite
    ) {}

    public record SavePatientRequest(
            @NotBlank(message = "Le nom est obligatoire")
            String nom,
            @NotBlank(message = "Le prénom est obligatoire")
            String prenom,
            @NotBlank(message = "Le téléphone est obligatoire")
            String telephone,
            @Email(message = "Adresse e-mail invalide")
            String email,
            LocalDate dateNaissance,
            Sexe sexe,
            String adresse,
            String assuranceNom,
            String assuranceNumero,
            Boolean rappelSmsActif,
            Boolean consentementDonnees,
            String statut
    ) {}

    public record AccesDossierDto(
            Long id,
            Long patientId,
            String utilisateurNom,
            String utilisateurRoles,
            ActionAudit action,
            String details,
            Instant dateAcces
    ) {}

    public record PatientAdminDetailDto(
            PatientDto patient,
            List<AgendaDtos.RendezVousDto> rendezVous,
            List<AccesDossierDto> accesDossier
    ) {}

    public record UpdateMyPatientProfileRequest(
            @Email(message = "Adresse e-mail invalide")
            String email,
            LocalDate dateNaissance,
            Sexe sexe,
            String adresse,
            String assuranceNom,
            String assuranceNumero,
            Boolean rappelSmsActif
    ) {}
}
