package ci.moncabinet.modules.tenant.controller;

import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.core.storage.FileDownloadResponse;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.*;
import ci.moncabinet.modules.tenant.service.OnboardingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
public class OnboardingController {

    public static final String TRACKING_TOKEN_HEADER = "X-Suivi-Token";

    private final OnboardingService onboardingService;

    public OnboardingController(OnboardingService onboardingService) {
        this.onboardingService = onboardingService;
    }

    @PostMapping(value = "/api/public/onboarding/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CabinetDossierDetailDto> registerCabinet(@Valid @RequestBody CabinetRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(onboardingService.registerCabinet(request));
    }

    @PostMapping(value = "/api/public/onboarding/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CabinetDossierDetailDto> registerCabinetWithDocuments(
            @Valid @RequestPart("request") CabinetRegistrationRequest request,
            @RequestParam(required = false) Map<String, MultipartFile> files
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(onboardingService.registerCabinetWithDocuments(request, files == null ? Map.of() : files));
    }

    @GetMapping("/api/public/onboarding/suivi/{numeroDossier}")
    public ResponseEntity<CabinetDossierDetailDto> getTracking(
            @PathVariable String numeroDossier,
            @RequestHeader(value = TRACKING_TOKEN_HEADER, required = false) String trackingToken
    ) {
        return ResponseEntity.ok(onboardingService.getDossierTracking(numeroDossier, trackingToken));
    }

    @PostMapping(value = "/api/public/onboarding/suivi/{numeroDossier}/documents/{codeType}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CabinetDossierDetailDto> uploadDocument(
            @PathVariable String numeroDossier,
            @PathVariable String codeType,
            @RequestParam("fichier") MultipartFile fichier,
            @RequestHeader(value = TRACKING_TOKEN_HEADER, required = false) String trackingToken
    ) {
        return ResponseEntity.ok(onboardingService.uploadOrReplaceDocument(numeroDossier, codeType, fichier, trackingToken));
    }

    @GetMapping("/api/public/onboarding/suivi/{numeroDossier}/documents/{codeType}/download")
    public ResponseEntity<byte[]> downloadDocument(
            @PathVariable String numeroDossier,
            @PathVariable String codeType,
            @RequestHeader(value = TRACKING_TOKEN_HEADER, required = false) String trackingToken
    ) {
        return FileDownloadResponse.of(
                onboardingService.downloadDocument(numeroDossier, codeType, trackingToken),
                codeType
        );
    }

    @PostMapping("/api/public/onboarding/activate")
    public ResponseEntity<CabinetDossierDetailDto> activateCabinetAccount(@Valid @RequestBody CabinetActivationRequest request) {
        return ResponseEntity.ok(onboardingService.activateCabinetAccount(request));
    }

    @GetMapping("/api/admin/onboarding-checklist")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<OnboardingChecklistDto> getChecklist(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(onboardingService.getChecklist(user.getCabinetId()));
    }

    @PutMapping("/api/admin/onboarding-checklist")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<OnboardingChecklistDto> updateChecklist(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody UpdateChecklistRequest request
    ) {
        return ResponseEntity.ok(onboardingService.updateChecklist(user.getCabinetId(), request));
    }

    @GetMapping("/api/admin/permissions")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<RolePermissionsMatrixDto> getPermissions(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(onboardingService.getPermissionsMatrix(user.getCabinetId()));
    }

    @PutMapping("/api/admin/permissions")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<RolePermissionsMatrixDto> updatePermissions(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody RolePermissionsMatrixDto request
    ) {
        return ResponseEntity.ok(onboardingService.updatePermissionsMatrix(user.getCabinetId(), request));
    }
}
