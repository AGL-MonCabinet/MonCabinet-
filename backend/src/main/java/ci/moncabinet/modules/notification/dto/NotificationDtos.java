package ci.moncabinet.modules.notification.dto;

import java.time.Instant;

public final class NotificationDtos {

    private NotificationDtos() {}

    public record NotificationDto(
            Long id,
            String title,
            String message,
            String category,
            Instant createdAt,
            boolean read,
            String actionTo
    ) {}
}
