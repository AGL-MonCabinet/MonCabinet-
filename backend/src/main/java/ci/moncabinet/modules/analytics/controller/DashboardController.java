package ci.moncabinet.modules.analytics.controller;
import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos;

import ci.moncabinet.modules.tenant.dto.AdminDashboardDtos.DashboardOverviewDto;
import ci.moncabinet.core.security.AuthenticatedUser;
import ci.moncabinet.modules.analytics.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('RESPONSABLE','SECRETAIRE','CAISSIERE','PRATICIEN')")
    public ResponseEntity<DashboardOverviewDto> getOverview(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "7D") String period
    ) {
        return ResponseEntity.ok(dashboardService.getOverview(user.getCabinetId(), period));
    }
}
