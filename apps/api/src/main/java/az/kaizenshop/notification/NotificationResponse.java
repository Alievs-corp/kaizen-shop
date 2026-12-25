package az.kaizenshop.notification;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import java.time.Instant;
import java.util.UUID;

public record NotificationResponse(
        UUID id,
        NotificationKind kind,
        ProductRef product,
        String title,
        String text,
        boolean read,
        Instant createdAt) {
}
