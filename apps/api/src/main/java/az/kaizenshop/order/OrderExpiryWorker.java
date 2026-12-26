package az.kaizenshop.order;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.orders.worker", havingValue = "true", matchIfMissing = true)
public class OrderExpiryWorker {

    private final OrderService orders;

    public OrderExpiryWorker(OrderService orders) {
        this.orders = orders;
    }

    @Scheduled(fixedDelayString = "PT30S", initialDelayString = "PT30S")
    public void expire() {
        orders.expireOverdue();
    }
}
