package ci.moncabinet.modules.superadmin.controller;

import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.superadmin.dto.SuperAdminDtos.*;
import ci.moncabinet.modules.superadmin.service.SuperAdminService;
import ci.moncabinet.modules.tenant.domain.StatutDossierCabinet;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.CabinetDossierDetailDto;
import ci.moncabinet.modules.tenant.dto.OnboardingDtos.ReviewDocumentRequest;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class SuperAdminController {

    private final SuperAdminService superAdminService;

    public SuperAdminController(SuperAdminService superAdminService) {
        this.superAdminService = superAdminService;
    }

    @GetMapping("/api/super-admin/dashboard")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<SuperAdminDashboardDto> getDashboard() {
        return ResponseEntity.ok(superAdminService.getDashboard());
    }

    @GetMapping("/api/super-admin/establishments")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<EstablishmentRowDto>> listEstablishments() {
        return ResponseEntity.ok(superAdminService.listEstablishments());
    }

    @GetMapping("/api/super-admin/establishments/{cabinetId}/dossier")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<CabinetDossierDetailDto> getEstablishmentDossier(@PathVariable Long cabinetId) {
        return ResponseEntity.ok(superAdminService.getEstablishmentDossier(cabinetId));
    }

    @GetMapping("/api/super-admin/establishments/{cabinetId}/map-profile")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<MapProfileSettingsDto> getEstablishmentMapProfile(@PathVariable Long cabinetId) {
        return ResponseEntity.ok(superAdminService.getMapProfileSettings(cabinetId));
    }

    @PutMapping("/api/super-admin/establishments/{cabinetId}/map-profile")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<MapProfileSettingsDto> updateEstablishmentMapProfile(
            @PathVariable Long cabinetId,
            @Valid @RequestBody UpdateMapProfileRequest request
    ) {
        return ResponseEntity.ok(superAdminService.updateMapProfile(cabinetId, request));
    }

    @GetMapping("/api/super-admin/verifications")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<VerificationOverviewDto> getVerifications(
            @RequestParam(required = false) StatutDossierCabinet statut
    ) {
        return ResponseEntity.ok(superAdminService.getVerifications(statut));
    }

    @PostMapping("/api/super-admin/verifications/{dossierId}/decision")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<CabinetDossierDetailDto> decideVerification(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable Long dossierId,
            @Valid @RequestBody VerificationDecisionRequest request
    ) {
        return ResponseEntity.ok(superAdminService.decideVerification(admin, dossierId, request));
    }

    @PatchMapping("/api/super-admin/verifications/{dossierId}/documents/{docId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<CabinetDossierDetailDto> reviewDocument(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable Long dossierId,
            @PathVariable Long docId,
            @Valid @RequestBody ReviewDocumentRequest request
    ) {
        return ResponseEntity.ok(superAdminService.reviewDocument(admin, dossierId, docId, request));
    }

    @GetMapping("/api/super-admin/verifications/{dossierId}/documents/{docId}/download")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Resource> downloadDocument(
            @PathVariable Long dossierId,
            @PathVariable Long docId
    ) {
        SuperAdminService.DownloadedDocument downloaded = superAdminService.loadDocument(dossierId, docId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + downloaded.filename().replace("\"", "_") + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(downloaded.contentType()))
                .body(downloaded.resource());
    }

    @GetMapping("/api/super-admin/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<PlatformUserDto>> listUsers() {
        return ResponseEntity.ok(superAdminService.listPlatformUsers());
    }

    @PatchMapping("/api/super-admin/users/{id}/toggle")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlatformUserDto> toggleUser(@PathVariable Long id) {
        return ResponseEntity.ok(superAdminService.toggleUserActive(id));
    }

    @GetMapping("/api/super-admin/plans")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<SubscriptionPlanDto>> listPlans() {
        return ResponseEntity.ok(superAdminService.listPlans());
    }

    @PutMapping("/api/super-admin/plans/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<SubscriptionPlanDto> updatePlan(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePlanRequest request
    ) {
        return ResponseEntity.ok(superAdminService.updatePlan(id, request));
    }

    @GetMapping("/api/super-admin/payments")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<PlatformPaymentDto>> listPayments() {
        return ResponseEntity.ok(superAdminService.listPlatformPayments());
    }

    @GetMapping("/api/super-admin/stats")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlatformStatsDto> getStats() {
        return ResponseEntity.ok(superAdminService.getStats());
    }

    @GetMapping("/api/super-admin/tickets")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<List<SupportTicketDto>> listTickets() {
        return ResponseEntity.ok(superAdminService.listTickets());
    }

    @PostMapping("/api/super-admin/tickets/{id}/resolve")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<SupportTicketDto> resolveTicket(
            @PathVariable Long id,
            @RequestBody(required = false) ResolveTicketRequest request
    ) {
        return ResponseEntity.ok(superAdminService.resolveTicket(id, request));
    }
}
