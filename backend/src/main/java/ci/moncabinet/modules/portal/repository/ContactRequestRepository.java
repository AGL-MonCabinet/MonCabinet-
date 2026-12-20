package ci.moncabinet.modules.portal.repository;

import ci.moncabinet.modules.portal.domain.ContactRequest;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactRequestRepository extends JpaRepository<ContactRequest, Long> {
}
