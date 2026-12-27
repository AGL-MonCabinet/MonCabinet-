package ci.moncabinet.modules.superadmin.controller;

import ci.moncabinet.modules.superadmin.dto.PlatformSettingsDtos.PlatformSettingsDto;
import ci.moncabinet.modules.superadmin.dto.PlatformSettingsDtos.PublicPlatformSettingsDto;
import ci.moncabinet.modules.superadmin.dto.PlatformSettingsDtos.UpdatePlatformSettingsRequest;
import ci.moncabinet.modules.superadmin.service.PlatformSettingsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PlatformSettingsController {

    private final PlatformSettingsService settingsService;

    public PlatformSettingsController(PlatformSettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping("/api/public/platform-settings")
    public ResponseEntity<PublicPlatformSettingsDto> getPublicSettings() {
        return ResponseEntity.ok(settingsService.getPublicSettings());
    }

    @GetMapping("/api/super-admin/platform-settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlatformSettingsDto> getSettings() {
        return ResponseEntity.ok(settingsService.getSettings());
    }

    @PutMapping("/api/super-admin/platform-settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<PlatformSettingsDto> updateSettings(
            @Valid @RequestBody UpdatePlatformSettingsRequest request
    ) {
        return ResponseEntity.ok(settingsService.updateSettings(request));
    }
}
