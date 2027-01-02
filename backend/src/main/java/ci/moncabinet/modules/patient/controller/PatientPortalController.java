package ci.moncabinet.modules.patient.controller;

import ci.moncabinet.core.common.ForbiddenException;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.core.storage.FileDownloadResponse;
import ci.moncabinet.modules.medical.dto.MedicalDtos.DocumentMedicalDto;
import ci.moncabinet.modules.medical.dto.MedicalDtos.DossierMedicalDetailDto;
import ci.moncabinet.modules.medical.dto.MedicalDtos.OrdonnanceDto;
import ci.moncabinet.modules.medical.service.DossierMedicalService;
import ci.moncabinet.modules.patient.dto.PatientDtos.PatientAdminDetailDto;
import ci.moncabinet.modules.patient.dto.PatientDtos.PatientDto;
import ci.moncabinet.modules.patient.dto.PatientDtos.UpdateMyPatientProfileRequest;
import ci.moncabinet.modules.patient.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/patient")
@PreAuthorize("hasRole('PATIENT')")
public class PatientPortalController {

    private final PatientService patientService;
    private final DossierMedicalService dossierMedicalService;

    public PatientPortalController(PatientService patientService, DossierMedicalService dossierMedicalService) {
        this.patientService = patientService;
        this.dossierMedicalService = dossierMedicalService;
    }

    @GetMapping("/mon-espace")
    public ResponseEntity<PatientAdminDetailDto> getMySpace(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user.getPatientId() == null) {
            throw new ForbiddenException("Aucun dossier patient rattaché à votre compte.");
        }
        return ResponseEntity.ok(patientService.getPatientAdminDetail(user, user.getPatientId()));
    }

    @PatchMapping("/rappel-sms")
    public ResponseEntity<PatientDto> updateSmsPreference(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody Map<String, Boolean> body
    ) {
        boolean actif = Boolean.TRUE.equals(body.get("rappelSmsActif"));
        return ResponseEntity.ok(patientService.updateMySmsPreference(user, actif));
    }

    @PatchMapping("/profil")
    public ResponseEntity<PatientDto> updateMyProfile(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody UpdateMyPatientProfileRequest request
    ) {
        return ResponseEntity.ok(patientService.updateMyProfile(user, request));
    }

    @GetMapping("/dossier-medical")
    public ResponseEntity<DossierMedicalDetailDto> getMyMedicalRecord(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(dossierMedicalService.getDossierForPatient(user));
    }

    @GetMapping("/ordonnances")
    public ResponseEntity<List<OrdonnanceDto>> listMyOrdonnances(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(dossierMedicalService.listOrdonnancesForPatient(user));
    }

    @GetMapping("/ordonnances/{id}/pdf")
    public ResponseEntity<byte[]> exportMyOrdonnancePdf(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        byte[] pdf = dossierMedicalService.exportOrdonnancePdfForPatient(user, id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=ordonnance-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/documents")
    public ResponseEntity<List<DocumentMedicalDto>> listMyDocuments(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(dossierMedicalService.listDocumentsForPatient(user));
    }

    @GetMapping("/documents/{id}/download")
    public ResponseEntity<byte[]> downloadMyDocument(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return FileDownloadResponse.of(
                dossierMedicalService.downloadDocumentForPatient(user, id),
                "document-medical-" + id
        );
    }
}
