package az.kaizenshop.order;

import az.kaizenshop.review.PurchaseHistory;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class OrderPurchaseHistory implements PurchaseHistory {

    private final OrderRepository orders;

    public OrderPurchaseHistory(OrderRepository orders) {
        this.orders = orders;
    }

    @Override
    public boolean hasBought(UUID userId, UUID productId) {
        return orders.hasBought(userId, productId, OrderStatus.BOUGHT);
    }

    @Override
    public boolean hasBoughtAnything(UUID userId) {
        return orders.existsByUserIdAndStatusIn(userId, OrderStatus.BOUGHT);
    }
}
