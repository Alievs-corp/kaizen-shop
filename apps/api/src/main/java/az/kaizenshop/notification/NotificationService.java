package az.kaizenshop.notification;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.PageResponse;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final CatalogService catalog;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, CatalogService catalog, Clock clock) {
        this.notifications = notifications;
        this.catalog = catalog;
        this.clock = clock;
    }

    @Transactional
    public void send(Collection<UUID> userIds, NotificationKind kind, UUID productId) {
        notifications.saveAll(userIds.stream()
                .map(userId -> {
                    Notification notification = new Notification();
                    notification.setUserId(userId);
                    notification.setKind(kind);
                    notification.setProductId(productId);
                    return notification;
                })
                .toList());
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(UUID userId, boolean unread, Integer page, Integer size) {
        Page<Notification> found =
                notifications.findForUser(userId, unread, PageResponse.request(page, size, Sort.unsorted()));
        Map<UUID, ProductRef> products =
                catalog.productRefs(found.stream().map(Notification::getProductId).collect(Collectors.toSet()));
        return PageResponse.of(found, item -> new NotificationResponse(
                item.getId(),
                item.getKind(),
                products.get(item.getProductId()),
                item.getReadAt() != null,
                item.getCreatedAt()));
    }

    @Transactional
    public void markRead(UUID userId) {
        notifications.markRead(userId, Instant.now(clock));
    }
}
