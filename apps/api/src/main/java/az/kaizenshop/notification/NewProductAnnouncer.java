package az.kaizenshop.notification;

import az.kaizenshop.catalog.ProductPublished;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class NewProductAnnouncer {

    private final BroadcastRepository broadcasts;
    private final BroadcastDeliveryRepository deliveries;
    private final NotificationPreferenceRepository preferences;
    private final Clock clock;

    public NewProductAnnouncer(
            BroadcastRepository broadcasts,
            BroadcastDeliveryRepository deliveries,
            NotificationPreferenceRepository preferences,
            Clock clock) {
        this.broadcasts = broadcasts;
        this.deliveries = deliveries;
        this.preferences = preferences;
        this.clock = clock;
    }

    @EventListener
    @Transactional
    public void onProductPublished(ProductPublished published) {
        UUID productId = published.productId();
        if (preferences.countByNewProductsConsentAtIsNotNull() == 0
                || broadcasts.existsByAnnouncedProductId(productId)) {
            return;
        }
        Instant now = Instant.now(clock);
        Broadcast broadcast = new Broadcast();
        broadcast.setKind(BroadcastKind.NEW_PRODUCT);
        broadcast.setChannel(BroadcastChannel.IN_APP);
        broadcast.setProductId(productId);
        broadcast.setAnnouncedProductId(productId);
        broadcast.setStatus(BroadcastStatus.SENDING);
        broadcast.setStartedAt(now);
        broadcasts.saveAndFlush(broadcast);
        deliveries.addAudience(broadcast.getId(), broadcast.topic().name(), now);
    }
}
