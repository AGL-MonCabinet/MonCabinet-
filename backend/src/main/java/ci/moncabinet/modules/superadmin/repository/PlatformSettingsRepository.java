package ci.moncabinet.modules.superadmin.repository;

import ci.moncabinet.modules.superadmin.domain.PlatformSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlatformSettingsRepository extends JpaRepository<PlatformSettings, Long> {
}
