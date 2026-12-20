package ci.moncabinet.modules.superadmin.repository;

import ci.moncabinet.modules.superadmin.domain.StatutTicket;
import ci.moncabinet.modules.superadmin.domain.SupportTicket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {
    List<SupportTicket> findAllByOrderByCreatedAtDesc();
    long countByStatutNot(StatutTicket statut);
}
