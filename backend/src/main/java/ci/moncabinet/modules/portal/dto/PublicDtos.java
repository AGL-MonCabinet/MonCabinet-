package ci.moncabinet.modules.portal.dto;

import ci.moncabinet.modules.patient.domain.Sexe;
import ci.moncabinet.modules.agenda.domain.StatutCreneau;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class PublicDtos {
    private PublicDtos() {}

    public record CabinetSummaryDto(
            Long id,
            String slug,
            String nom,
            String slogan,
            String adresse,
            String commune,
            String telephone,
            String email,
            String horaires,
            String logoUrl,
            int nombrePraticiens
    ) {}

    public record PublicEstablishmentMapDto(
            Long id,
            String slug,
            String nom,
            String description,
            String categorie,
            String adresse,
            String commune,
            Double latitude,
            Double longitude,
            String imageUrl,
            String specialitePrincipale,
            List<String> specialites
    ) {}

    public record PraticienPublicDto(
            Long id,
            String nom,
            String prenom,
            String nomComplet,
            String specialite,
            String bio,
            String numeroOrdre,
            Long tarifConsultationFcfa,
            String couleurAgenda
    ) {}

    public record MotifPublicDto(
            Long id,
            String libelle,
            Integer dureeMinutes,
            Long tarifFcfa
    ) {}

    public record TarifPublicDto(
            Long id,
            String code,
            String libelle,
            Long tarifFcfa
    ) {}

    public record CreneauPublicDto(
            Long id,
            Long praticienId,
            String praticienNom,
            LocalDate dateCreneau,
            LocalTime heureDebut,
            LocalTime heureFin,
            int quota,
            long placesReservees,
            long placesRestantes,
            StatutCreneau statut
    ) {}

    public record CabinetPortalDto(
            CabinetSummaryDto cabinet,
            List<PraticienPublicDto> praticiens,
            List<MotifPublicDto> motifs,
            List<TarifPublicDto> tarifs
    ) {}

    public record PublicDiscoveryCabinetDto(
            Long id,
            String slug,
            String nom,
            String slogan,
            String typeEtablissement,
            String specialitePrincipale,
            String adresse,
            String commune,
            String ville,
            String telephone,
            String email,
            String horaires,
            String logoUrl,
            Double latitude,
            Double longitude,
            int nombrePraticiens,
            List<String> specialites
    ) {}

    public record PublicDiscoveryDoctorDto(
            Long id,
            String nom,
            String prenom,
            String nomComplet,
            String specialite,
            String bio,
            String numeroOrdre,
            Long tarifConsultationFcfa,
            String couleurAgenda,
            Long cabinetId,
            String cabinetSlug,
            String cabinetNom,
            String typeEtablissement,
            String adresse,
            String commune,
            String ville,
            List<CreneauPublicDto> prochainsCreneaux
    ) {}

    public record PublicDiscoveryDto(
            List<PublicDiscoveryCabinetDto> cabinets,
            List<PublicDiscoveryDoctorDto> praticiens,
            List<String> specialites,
            List<String> communes,
            List<String> typesEtablissement
    ) {}

    public record PublicDoctorDetailDto(
            PublicDiscoveryDoctorDto praticien,
            PublicDiscoveryCabinetDto cabinet,
            List<MotifPublicDto> motifs,
            List<TarifPublicDto> tarifs,
            List<CreneauPublicDto> creneaux
    ) {}

    public record PublicBookingRequest(
            @NotNull(message = "Le créneau est obligatoire")
            Long creneauId,
            Long motifId,
            @NotBlank(message = "Le motif de consultation est obligatoire")
            String motifLibelle,
            @NotBlank(message = "Le nom est obligatoire")
            String nom,
            @NotBlank(message = "Le prénom est obligatoire")
            String prenom,
            @NotBlank(message = "Le téléphone est obligatoire")
            String telephone,
            @NotBlank(message = "L'adresse e-mail est obligatoire")
            @Email(message = "Adresse e-mail invalide")
            String email,
            LocalDate dateNaissance,
            Sexe sexe,
            String assuranceNom,
            String assuranceNumero,
            boolean rappelSmsActif,
            @AssertTrue(message = "Votre consentement explicite est requis pour confirmer la prise de rendez-vous")
            boolean consentementDonnees,
            String codeVerification,
            String notes
    ) {}

    public record PublicBookingConfirmationDto(
            Long rendezVousId,
            String reference,
            String cabinetNom,
            String cabinetAdresse,
            String cabinetTelephone,
            String praticienNom,
            String praticienSpecialite,
            LocalDate dateRdv,
            LocalTime heureDebut,
            LocalTime heureFin,
            String motifLibelle,
            String patientNomComplet,
            String patientTelephone,
            String smsStatut,
            String smsMessageInfo,
            Instant createdAt
    ) {}

    public record ContactRequestDto(
            @NotBlank(message = "Le nom de l'établissement est obligatoire")
            @Size(max = 160, message = "Le nom de l'établissement ne doit pas dépasser 160 caractères")
            String etablissementNom,
            @NotBlank(message = "Le nom du responsable est obligatoire")
            @Size(max = 160, message = "Le nom du responsable ne doit pas dépasser 160 caractères")
            String responsableNom,
            @NotBlank(message = "L'adresse e-mail professionnelle est obligatoire")
            @Email(message = "Adresse e-mail professionnelle invalide")
            @Size(max = 160)
            String email,
            @NotBlank(message = "Le numéro de téléphone est obligatoire")
            @Size(min = 8, max = 40, message = "Numéro de téléphone invalide")
            String telephone,
            @NotBlank(message = "Le type d'établissement est obligatoire")
            @Size(max = 80)
            String typeEtablissement,
            @NotBlank(message = "L'objet de la demande est obligatoire")
            @Size(max = 160)
            String objet,
            @NotBlank(message = "Le message est obligatoire")
            @Size(min = 20, max = 3000, message = "Votre message doit contenir entre 20 et 3000 caractères")
            String message,
            @AssertTrue(message = "Veuillez confirmer votre consentement au traitement de vos données")
            boolean consentement,
            @Size(max = 255)
            String website
    ) {}

    public record ContactSubmissionResponse(
            String reference,
            String message
    ) {}

    public record NewsletterSubscriptionDto(
            @NotBlank(message = "L'adresse e-mail est obligatoire")
            @Email(message = "Adresse e-mail invalide")
            @Size(max = 160)
            String email,
            @AssertTrue(message = "Votre consentement est requis pour recevoir la newsletter")
            boolean consentement,
            @Size(max = 255)
            String website
    ) {}

    public record NewsletterResponse(
            String message,
            boolean subscribed
    ) {}

    public record NewsletterUnsubscribeDto(
            @NotBlank(message = "L'adresse e-mail est obligatoire")
            @Email(message = "Adresse e-mail invalide")
            @Size(max = 160)
            String email
    ) {}
}
