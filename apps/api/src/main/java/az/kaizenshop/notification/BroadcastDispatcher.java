package az.kaizenshop.notification;

import az.kaizenshop.catalog.CatalogService;
import az.kaizenshop.user.User;
import az.kaizenshop.user.UserService;
import az.kaizenshop.user.UserStatus;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class BroadcastDispatcher {

    static final int MAX_ATTEMPTS = 3;
    static final Duration ABANDONED_AFTER = Duration.ofMinutes(10);
    private static final Logger log = LoggerFactory.getLogger(BroadcastDispatcher.class);
    private static final Duration RETRY_STEP = Duration.ofMinutes(1);
    private static final int BATCH = 100;

    private final BroadcastRepository broadcasts;
    private final BroadcastDeliveryRepository deliveries;
    private final NotificationPreferenceRepository preferences;
    private final NotificationRepository notifications;
    private final CatalogService catalog;
    private final UserService users;
    private final SmsSender sms;
    private final TransactionTemplate transaction;
    private final Clock clock;

    public BroadcastDispatcher(
            BroadcastRepository broadcasts,
            BroadcastDeliveryRepository deliveries,
            NotificationPreferenceRepository preferences,
            NotificationRepository notifications,
            CatalogService catalog,
            UserService users,
            SmsSender sms,
            PlatformTransactionManager transactions,
            Clock clock) {
        this.broadcasts = broadcasts;
        this.deliveries = deliveries;
        this.preferences = preferences;
        this.notifications = notifications;
        this.catalog = catalog;
        this.users = users;
        this.sms = sms;
        this.transaction = new TransactionTemplate(transactions);
        this.clock = clock;
    }

    public void run() {
        Instant now = Instant.now(clock);
        transaction.executeWithoutResult(status -> deliveries.abandonClaims(now.minus(ABANDONED_AFTER), now));
        deliveries.findDue(now, PageRequest.of(0, BATCH)).forEach(this::deliver);
        transaction.executeWithoutResult(status -> broadcasts.finishDelivered(Instant.now(clock)));
    }

    private void deliver(UUID id) {
        SmsMessage message;
        try {
            message = transaction.execute(status -> prepare(id));
        } catch (RuntimeException e) {
            log.error("Delivery {} could not be prepared", id, e);
            settle(id, DeliveryStatus.PENDING, SmsResult.notSent("Internal error"));
            return;
        }
        if (message != null) {
            settle(id, DeliveryStatus.SENDING, dispatch(id, message));
        }
    }

    private SmsMessage prepare(UUID id) {
        if (deliveries.claim(id, Instant.now(clock)) == 0) {
            return null;
        }
        BroadcastDelivery delivery = deliveries.findById(id).orElseThrow();
        Broadcast broadcast = broadcasts.findById(delivery.getBroadcastId()).orElseThrow();
        User user = users.get(delivery.getUserId());
        String obstacle = obstacle(broadcast, user);
        if (obstacle != null) {
            delivery.setStatus(DeliveryStatus.SKIPPED);
            delivery.setDetail(obstacle);
            return null;
        }
        if (broadcast.getChannel() == BroadcastChannel.SMS) {
            return new SmsMessage(user.getPhone(), broadcast.getText().resolve(user.getLocale()));
        }
        Notification notification = new Notification();
        notification.setUserId(user.getId());
        notification.setKind(
                broadcast.getKind() == BroadcastKind.NEW_PRODUCT ? NotificationKind.NEW_PRODUCT : NotificationKind.NEWS);
        notification.setProductId(broadcast.getProductId());
        notification.setBroadcastId(broadcast.getId());
        notifications.save(notification);
        delivery.setStatus(DeliveryStatus.SENT);
        return null;
    }

    private String obstacle(Broadcast broadcast, User user) {
        if (broadcast.getStatus() != BroadcastStatus.SENDING) {
            return "Broadcast cancelled";
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            return "Account blocked";
        }
        if (broadcast.getChannel() == BroadcastChannel.SMS && user.getPhone() == null) {
            return "No phone number";
        }
        boolean agreed = preferences.lockByUserId(user.getId())
                .filter(preference -> preference.allows(broadcast.topic()))
                .isPresent();
        if (!agreed) {
            return "Opted out";
        }
        if (broadcast.getProductId() != null && !catalog.isActive(broadcast.getProductId())) {
            return "Product is not on sale";
        }
        return null;
    }

    private SmsResult dispatch(UUID id, SmsMessage message) {
        try {
            return sms.send(message);
        } catch (RuntimeException e) {
            log.error("Delivery {} ended without an answer", id, e);
            return SmsResult.unconfirmed("Internal error");
        }
    }

    private void settle(UUID id, DeliveryStatus expected, SmsResult result) {
        transaction.executeWithoutResult(status -> deliveries.lockById(id)
                .filter(delivery -> delivery.getStatus() == expected)
                .ifPresent(delivery -> record(delivery, result, expected == DeliveryStatus.PENDING)));
    }

    private boolean stillSending(UUID broadcastId) {
        return broadcasts.lockById(broadcastId)
                .filter(broadcast -> broadcast.getStatus() == BroadcastStatus.SENDING)
                .isPresent();
    }

    private void record(BroadcastDelivery delivery, SmsResult result, boolean uncounted) {
        delivery.setReference(result.reference());
        delivery.setDetail(result.detail());
        switch (result.outcome()) {
            case SENT -> delivery.setStatus(DeliveryStatus.SENT);
            case REJECTED -> delivery.setStatus(DeliveryStatus.FAILED);
            case UNCONFIRMED -> delivery.setStatus(DeliveryStatus.UNCONFIRMED);
            case NOT_SENT -> {
                if (uncounted) {
                    delivery.setAttempts(delivery.getAttempts() + 1);
                }
                boolean again = delivery.getAttempts() < MAX_ATTEMPTS && stillSending(delivery.getBroadcastId());
                delivery.setStatus(again ? DeliveryStatus.PENDING : DeliveryStatus.FAILED);
                delivery.setNextAttemptAt(Instant.now(clock).plus(RETRY_STEP.multipliedBy(delivery.getAttempts())));
            }
        }
    }
}
