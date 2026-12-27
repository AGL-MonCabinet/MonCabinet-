package ci.moncabinet.modules.superadmin.service;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.modules.superadmin.domain.PlatformSettings;
import ci.moncabinet.modules.superadmin.dto.PlatformSettingsDtos.PlatformSettingsDto;
import ci.moncabinet.modules.superadmin.dto.PlatformSettingsDtos.PublicPlatformSettingsDto;
import ci.moncabinet.modules.superadmin.dto.PlatformSettingsDtos.UpdatePlatformSettingsRequest;
import ci.moncabinet.modules.superadmin.repository.PlatformSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class PlatformSettingsService {

    private static final long SETTINGS_ID = 1L;

    private final PlatformSettingsRepository repository;

    public PlatformSettingsService(PlatformSettingsRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public PlatformSettingsDto getSettings() {
        PlatformSettings settings = getRequiredSettings();
        return new PlatformSettingsDto(
                settings.isCabinetRegistrationEnabled(),
                settings.getSupportEmail(),
                settings.getUpdatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PublicPlatformSettingsDto getPublicSettings() {
        PlatformSettings settings = getRequiredSettings();
        return new PublicPlatformSettingsDto(
                settings.isCabinetRegistrationEnabled(),
                settings.getSupportEmail()
        );
    }

    @Transactional
    public PlatformSettingsDto updateSettings(UpdatePlatformSettingsRequest request) {
        PlatformSettings settings = getRequiredSettings();
        settings.setCabinetRegistrationEnabled(request.cabinetRegistrationEnabled());
        settings.setSupportEmail(request.supportEmail().trim().toLowerCase(Locale.ROOT));
        settings = repository.save(settings);
        return new PlatformSettingsDto(
                settings.isCabinetRegistrationEnabled(),
                settings.getSupportEmail(),
                settings.getUpdatedAt()
        );
    }

    @Transactional(readOnly = true)
    public void requireCabinetRegistrationEnabled() {
        if (!getRequiredSettings().isCabinetRegistrationEnabled()) {
            throw new BusinessException(
                    "CABINET_REGISTRATION_CLOSED",
                    "Les inscriptions des cabinets sont temporairement fermées."
            );
        }
    }

    private PlatformSettings getRequiredSettings() {
        return repository.findById(SETTINGS_ID)
                .orElseThrow(() -> new IllegalStateException("Les paramètres plateforme ne sont pas initialisés."));
    }
}
