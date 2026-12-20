package ci.moncabinet.modules.tenant.controller;
import ci.moncabinet.modules.portal.dto.PublicDtos;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos;

import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos.*;
import ci.moncabinet.modules.portal.dto.PublicDtos.CabinetSummaryDto;
import ci.moncabinet.modules.portal.dto.PublicDtos.MotifPublicDto;
import ci.moncabinet.modules.portal.dto.PublicDtos.PraticienPublicDto;
import ci.moncabinet.modules.portal.dto.PublicDtos.TarifPublicDto;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.tenant.service.AdminService;
import ci.moncabinet.modules.notification.service.SmsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final SmsService smsService;

    public AdminController(AdminService adminService, SmsService smsService) {
        this.adminService = adminService;
        this.smsService = smsService;
    }

    @GetMapping("/cabinet")
    @PreAuthorize("hasAnyRole('RESPONSABLE','SECRETAIRE','CAISSIERE','PRATICIEN')")
    public ResponseEntity<CabinetSummaryDto> getCabinet(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminService.getCabinet(user.getCabinetId()));
    }

    @PutMapping("/cabinet")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<CabinetSummaryDto> updateCabinet(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody UpdateCabinetRequest request
    ) {
        return ResponseEntity.ok(adminService.updateCabinet(user.getCabinetId(), request));
    }

    @GetMapping("/staff")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<List<StaffAccountDto>> listStaff(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminService.listStaff(user.getCabinetId()));
    }

    @PostMapping("/staff")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<StaffAccountDto> createStaff(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateStaffRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createStaff(user.getCabinetId(), request));
    }

    @PutMapping("/staff/{id}")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<StaffAccountDto> updateStaff(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaffRequest request
    ) {
        return ResponseEntity.ok(adminService.updateStaff(user.getCabinetId(), id, request));
    }

    @PostMapping("/staff/{id}/reset-password")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<Void> resetPassword(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        adminService.resetStaffPassword(user.getCabinetId(), id, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/praticiens")
    @PreAuthorize("hasAnyRole('RESPONSABLE','SECRETAIRE','CAISSIERE','PRATICIEN')")
    public ResponseEntity<List<PraticienPublicDto>> listPraticiens(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminService.listPraticiens(user.getCabinetId()));
    }

    @GetMapping("/motifs")
    @PreAuthorize("hasAnyRole('RESPONSABLE','SECRETAIRE','CAISSIERE','PRATICIEN')")
    public ResponseEntity<List<MotifPublicDto>> listMotifs(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminService.listMotifs(user.getCabinetId()));
    }

    @PostMapping("/motifs")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<MotifPublicDto> createMotif(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SaveMotifRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.saveMotif(user.getCabinetId(), null, request));
    }

    @PutMapping("/motifs/{id}")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<MotifPublicDto> updateMotif(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody SaveMotifRequest request
    ) {
        return ResponseEntity.ok(adminService.saveMotif(user.getCabinetId(), id, request));
    }

    @GetMapping("/tarifs")
    @PreAuthorize("hasAnyRole('RESPONSABLE','SECRETAIRE','CAISSIERE','PRATICIEN')")
    public ResponseEntity<List<TarifPublicDto>> listTarifs(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminService.listTarifActes(user.getCabinetId()));
    }

    @PostMapping("/tarifs")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<TarifPublicDto> createTarif(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SaveTarifActeRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.saveTarifActe(user.getCabinetId(), null, request));
    }

    @PutMapping("/tarifs/{id}")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<TarifPublicDto> updateTarif(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody SaveTarifActeRequest request
    ) {
        return ResponseEntity.ok(adminService.saveTarifActe(user.getCabinetId(), id, request));
    }

    @GetMapping("/abonnement")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<AbonnementDetailDto> getAbonnement(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(adminService.getAbonnement(user.getCabinetId()));
    }

    @PostMapping("/abonnement/renouveler")
    @PreAuthorize("hasRole('RESPONSABLE')")
    public ResponseEntity<AbonnementDetailDto> renewAbonnement(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody RenewAbonnementRequest request
    ) {
        return ResponseEntity.ok(adminService.renewAbonnement(user, request));
    }

    @GetMapping("/sms-logs")
    @PreAuthorize("hasAnyRole('RESPONSABLE','SECRETAIRE')")
    public ResponseEntity<List<SmsLogDto>> listSmsLogs(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok(smsService.listLogs(user.getCabinetId()));
    }
}
