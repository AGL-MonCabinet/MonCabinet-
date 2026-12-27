package ci.moncabinet.modules.superadmin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class PlatformSettingsDtos {

    private PlatformSettingsDtos() {}

    public record PlatformSettingsDto(
            boolean cabinetRegistrationEnabled,
            String supportEmail,
            Instant updatedAt
    ) {}

    public record PublicPlatformSettingsDto(
            boolean cabinetRegistrationEnabled,
            String supportEmail
    ) {}

    public record UpdatePlatformSettingsRequest(
            @NotNull Boolean cabinetRegistrationEnabled,
            @NotBlank @Email @Size(max = 160) String supportEmail
    ) {}
}
