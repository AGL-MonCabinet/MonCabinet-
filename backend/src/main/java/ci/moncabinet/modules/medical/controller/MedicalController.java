package ci.moncabinet.modules.medical.controller;
import ci.moncabinet.core.storage.FileDownloadResponse;
import ci.moncabinet.modules.medical.dto.MedicalDtos;

import ci.moncabinet.modules.medical.domain.CategorieDocumentMedical;
import ci.moncabinet.modules.medical.dto.MedicalDtos.*;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.medical.service.DossierMedicalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/medical")
@PreAuthorize("hasRole('PRATICIEN')")
public class MedicalController {

    private final DossierMedicalService dossierMedicalService;

    public MedicalController(DossierMedicalService dossierMedicalService) {
        this.dossierMedicalService = dossierMedicalService;
    }

    @GetMapping("/dossiers/patient/{patientId}")
    public ResponseEntity<DossierMedicalDetailDto> getDossier(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long patientId
    ) {
        return ResponseEntity.ok(dossierMedicalService.getDossierByPatient(user, patientId));
    }

    @PutMapping("/dossiers/patient/{patientId}")
    public ResponseEntity<DossierMedicalDetailDto> updateDossier(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long patientId,
            @RequestBody UpdateDossierMedicalRequest request
    ) {
        return ResponseEntity.ok(dossierMedicalService.updateDossierInfo(user, patientId, request));
    }

    @PostMapping("/dossiers/patient/{patientId}/consultations")
    public ResponseEntity<ConsultationDto> addConsultation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long patientId,
            @Valid @RequestBody CreateConsultationRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(dossierMedicalService.addConsultation(user, patientId, request));
    }

    @GetMapping("/ordonnances")
    public ResponseEntity<List<OrdonnanceDto>> listOrdonnances(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(dossierMedicalService.listOrdonnancesCabinet(user));
    }

    @PostMapping("/ordonnances")
    public ResponseEntity<OrdonnanceDto> createOrdonnance(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SaveOrdonnanceRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(dossierMedicalService.createOrdonnance(user, request));
    }

    @PutMapping("/ordonnances/{id}")
    public ResponseEntity<OrdonnanceDto> updateOrdonnance(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody SaveOrdonnanceRequest request
    ) {
        return ResponseEntity.ok(dossierMedicalService.updateOrdonnance(user, id, request));
    }

    @PostMapping("/ordonnances/{id}/signer")
    public ResponseEntity<OrdonnanceDto> signOrdonnance(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(dossierMedicalService.signOrdonnance(user, id));
    }

    @GetMapping("/consultations")
    public ResponseEntity<List<ConsultationDto>> listConsultations(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(dossierMedicalService.listConsultationsCabinet(user));
    }

    @GetMapping("/documents")
    public ResponseEntity<List<DocumentMedicalDto>> listDocuments(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) CategorieDocumentMedical categorie
    ) {
        return ResponseEntity.ok(dossierMedicalService.listDocumentsCabinet(user, categorie));
    }

    @PostMapping("/documents")
    public ResponseEntity<DocumentMedicalDto> createDocument(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateDocumentMedicalRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(dossierMedicalService.createDocument(user, request));
    }

    @PostMapping(value = "/documents/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentMedicalDto> uploadDocument(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestPart("request") UploadDocumentMedicalRequest request,
            @RequestParam("fichier") MultipartFile fichier
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(dossierMedicalService.createDocumentWithFile(user, request, fichier));
    }

    @GetMapping("/documents/{id}/download")
    public ResponseEntity<byte[]> downloadDocument(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return FileDownloadResponse.of(
                dossierMedicalService.downloadDocumentForPractitioner(user, id),
                "document-medical-" + id
        );
    }

    @GetMapping("/ordonnances/{id}/pdf")
    public ResponseEntity<byte[]> exportOrdonnancePdf(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        byte[] pdf = dossierMedicalService.exportOrdonnancePdf(user, id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=ordonnance-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
