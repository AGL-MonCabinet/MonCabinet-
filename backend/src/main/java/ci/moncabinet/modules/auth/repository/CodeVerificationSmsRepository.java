package ci.moncabinet.modules.auth.repository;

import ci.moncabinet.modules.auth.domain.CodeVerificationSms;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CodeVerificationSmsRepository extends JpaRepository<CodeVerificationSms, Long> {
    Optional<CodeVerificationSms> findTopByCabinetIdAndTelephoneOrderByCreatedAtDesc(Long cabinetId, String telephone);
}
