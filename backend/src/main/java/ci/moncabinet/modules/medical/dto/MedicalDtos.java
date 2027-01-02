package ci.moncabinet.modules.medical.dto;

import ci.moncabinet.modules.medical.domain.CategorieDocumentMedical;
import ci.moncabinet.modules.patient.dto.PatientDtos;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class MedicalDtos {
    private MedicalDtos() {}

    public record ConsultationDto(
            Long id,
            Long dossierMedicalId,
            Long patientId,
            String patientNomComplet,
            Long praticienId,
            String praticienNomComplet,
            String praticienSpecialite,
            Long rendezVousId,
            Instant dateConsultation,
            String typeConsultation,
            String tensionArterielle,
            Integer poulsBpm,
            String temperatureC,
            String poidsKg,
            String motif,
            String observations,
            String examenClinique,
            String diagnostic,
            String conduiteATenir,
            String actesRealises,
            String notesComplementaires
    ) {}

    public record CreateConsultationRequest(
            Long rendezVousId,
            String typeConsultation,
            String tensionArterielle,
            Integer poulsBpm,
            String temperatureC,
            String poidsKg,
            @NotBlank(message = "Le motif est obligatoire")
            String motif,
            String observations,
            String examenClinique,
            String diagnostic,
            String conduiteATenir,
            String actesRealises,
            List<Long> tarifActeIds,
            String notesComplementaires,
            boolean marquerTermine
    ) {}

    public record LigneOrdonnanceDto(
            Long id,
            Integer ordre,
            String medicament,
            String posologie,
            String duree,
            String instructions
    ) {}

    public record LigneOrdonnanceRequest(
            @NotBlank(message = "Le médicament est obligatoire")
            String medicament,
            @NotBlank(message = "La posologie est obligatoire")
            String posologie,
            @NotBlank(message = "La durée est obligatoire")
            String duree,
            String instructions
    ) {}

    public record OrdonnanceDto(
            Long id,
            String numeroOrdonnance,
            Long dossierMedicalId,
            Long patientId,
            String patientNomComplet,
            LocalDate patientDateNaissance,
            String patientTelephone,
            Long consultationId,
            Long praticienId,
            String praticienNomComplet,
            String praticienSpecialite,
            String praticienNumeroOrdre,
            String cabinetNom,
            String cabinetAdresse,
            String cabinetTelephone,
            LocalDate dateOrdonnance,
            boolean signee,
            Instant dateSignature,
            String instructionsGenerales,
            List<LigneOrdonnanceDto> lignes
    ) {}

    public record SaveOrdonnanceRequest(
            @NotNull(message = "Le patient est obligatoire") Long patientId,
            Long consultationId,
            String instructionsGenerales,
            @NotEmpty(message = "Ajoutez au moins un médicament à l'ordonnance")
            @Valid
            List<LigneOrdonnanceRequest> lignes
    ) {}

    public record UpdateDossierMedicalRequest(
            String groupeSanguin,
            String antecedents,
            String allergies,
            String notesGenerales
    ) {}

    public record DocumentMedicalDto(
            Long id,
            Long patientId,
            String patientNomComplet,
            Long praticienId,
            String praticienNomComplet,
            String titre,
            CategorieDocumentMedical categorie,
            String nomFichier,
            String tailleLabel,
            String resume,
            LocalDate dateDocument,
            boolean fichierDisponible
    ) {}

    public record CreateDocumentMedicalRequest(
            @NotNull Long patientId,
            @NotBlank String titre,
            @NotNull CategorieDocumentMedical categorie,
            @NotBlank String nomFichier,
            String tailleLabel,
            String resume,
            LocalDate dateDocument
    ) {}

    public record UploadDocumentMedicalRequest(
            @NotNull Long patientId,
            @NotBlank String titre,
            @NotNull CategorieDocumentMedical categorie,
            String resume,
            LocalDate dateDocument
    ) {}

    public record DossierMedicalDetailDto(
            Long id,
            PatientDtos.PatientDto patient,
            String groupeSanguin,
            String antecedents,
            String allergies,
            String notesGenerales,
            List<ConsultationDto> consultations,
            List<OrdonnanceDto> ordonnances,
            List<DocumentMedicalDto> documents,
            List<PatientDtos.AccesDossierDto> accesAudit
    ) {}
}
