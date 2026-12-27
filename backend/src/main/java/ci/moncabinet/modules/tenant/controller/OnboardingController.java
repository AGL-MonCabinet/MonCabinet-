package ci.moncabinet.modules.tenant.controller;

import ci.moncabinet.core.security.AuthenticatedUser;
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

@RestController
public class OnboardingController {

    private final OnboardingService onboardingService;

    public OnboardingController(OnboardingService onboardingService) {
        this.onboardingService = onboardingService;
    }

    @PostMapping("/api/public/onboarding/register")
    public ResponseEntity<CabinetDossierDetailDto> registerCabinet(@Valid @RequestBody CabinetRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(onboardingService.registerCabinet(request));
    }

    @GetMapping("/api/public/onboarding/suivi/{numeroDossier}")
    public ResponseEntity<CabinetDossierDetailDto> getTracking(@PathVariable String numeroDossier) {
        return ResponseEntity.ok(onboardingService.getDossierTracking(numeroDossier));
    }

    @PostMapping(value = "/api/public/onboarding/suivi/{numeroDossier}/documents/{docId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CabinetDossierDetailDto> uploadDossierDocument(
            @PathVariable String numeroDossier,
            @PathVariable Long docId,
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(onboardingService.uploadDocument(numeroDossier, docId, file));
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
