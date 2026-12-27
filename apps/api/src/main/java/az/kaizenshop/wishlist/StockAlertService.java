package az.kaizenshop.wishlist;

import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.catalog.IdCount;
import az.kaizenshop.catalog.ProductChanged;
import az.kaizenshop.common.ApiException;
import az.kaizenshop.notification.NotificationKind;
import az.kaizenshop.notification.NotificationService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StockAlertService {

    private final StockAlertRepository alerts;
    private final CatalogService catalog;
    private final NotificationService notifications;
    private final Clock clock;

    public StockAlertService(
            StockAlertRepository alerts, CatalogService catalog, NotificationService notifications, Clock clock) {
        this.alerts = alerts;
        this.catalog = catalog;
        this.notifications = notifications;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<UUID> list(UUID userId) {
        return alerts.findProductIds(userId);
    }

    @Transactional(readOnly = true)
    public Map<UUID, Long> countByProduct() {
        return IdCount.toMap(alerts.countByProduct());
    }

    @Transactional
    public List<UUID> subscribe(UUID userId, UUID productId) {
        if (catalog.lockedInStock(productId)) {
            throw ApiException.conflict("Product is in stock");
        }
        alerts.insertIfAbsent(UUID.randomUUID(), userId, productId, Instant.now(clock));
        return alerts.findProductIds(userId);
    }

    @Transactional
    public List<UUID> unsubscribe(UUID userId, UUID productId) {
        alerts.remove(userId, productId);
        return alerts.findProductIds(userId);
    }

    @EventListener
    @Transactional
    public void onProductChanged(ProductChanged change) {
        Set<UUID> awaited = alerts.findAwaited(change.productIds());
        for (UUID productId : catalog.inStock(awaited)) {
            List<UUID> subscribers = alerts.lockSubscribers(productId).stream()
                    .map(StockAlert::getUserId)
                    .toList();
            notifications.send(subscribers, NotificationKind.BACK_IN_STOCK, productId);
            alerts.removeAll(productId, subscribers);
        }
    }
}
