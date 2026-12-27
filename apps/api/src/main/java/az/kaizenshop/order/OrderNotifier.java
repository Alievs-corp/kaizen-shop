package az.kaizenshop.order;

import az.kaizenshop.notification.NotificationService;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class OrderNotifier {

    private final NotificationService notifications;

    public OrderNotifier(NotificationService notifications) {
        this.notifications = notifications;
    }

    @EventListener
    public void onStatusChanged(OrderStatusChanged change) {
        if (change.status() != OrderStatus.PENDING_PAYMENT) {
            notifications.sendOrderStatus(
                    change.userId(), change.orderId(), change.number(), change.status().name());
        }
    }
}
