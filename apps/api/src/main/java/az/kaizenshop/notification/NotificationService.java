package az.kaizenshop.notification;

import az.kaizenshop.catalog.CatalogDtos.ProductRef;
import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.common.PageResponse;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final BroadcastRepository broadcasts;
    private final CatalogService catalog;
    private final Clock clock;

    public NotificationService(
            NotificationRepository notifications,
            BroadcastRepository broadcasts,
            CatalogService catalog,
            Clock clock) {
        this.notifications = notifications;
        this.broadcasts = broadcasts;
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

    @Transactional
    public void sendOrderStatus(UUID userId, UUID orderId, long number, String status) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setKind(NotificationKind.ORDER_STATUS);
        notification.setOrderId(orderId);
        notification.setOrderNumber(number);
        notification.setOrderStatus(status);
        notifications.save(notification);
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(UUID userId, boolean unread, Integer page, Integer size) {
        Page<Notification> found =
                notifications.findForUser(userId, unread, PageResponse.request(page, size, Sort.unsorted()));
        Map<UUID, ProductRef> products = catalog.productRefs(ids(found, Notification::getProductId));
        Map<UUID, Broadcast> sources = broadcasts.findAllById(ids(found, Notification::getBroadcastId)).stream()
                .collect(Collectors.toMap(Broadcast::getId, Function.identity()));
        return PageResponse.of(found, item -> {
            Broadcast source = item.getBroadcastId() == null ? null : sources.get(item.getBroadcastId());
            return new NotificationResponse(
                    item.getId(),
                    item.getKind(),
                    item.getProductId() == null ? null : products.get(item.getProductId()),
                    source == null ? "" : source.getTitle().current(),
                    source == null ? "" : source.getText().current(),
                    NotificationResponse.OrderNews.from(item),
                    item.getReadAt() != null,
                    item.getCreatedAt());
        });
    }

    private static Set<UUID> ids(Page<Notification> found, Function<Notification, UUID> reference) {
        return found.stream().map(reference).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    @Transactional
    public void markRead(UUID userId) {
        notifications.markRead(userId, Instant.now(clock));
    }
}
