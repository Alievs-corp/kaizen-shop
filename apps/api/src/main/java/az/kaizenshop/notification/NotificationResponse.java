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
        OrderNews order,
        boolean read,
        Instant createdAt) {

    public record OrderNews(UUID id, long number, String status) {

        static OrderNews from(Notification notification) {
            return notification.getOrderId() == null
                    ? null
                    : new OrderNews(
                            notification.getOrderId(), notification.getOrderNumber(), notification.getOrderStatus());
        }
    }
}
