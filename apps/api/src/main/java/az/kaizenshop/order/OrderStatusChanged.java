package az.kaizenshop.order;

import java.util.UUID;

public record OrderStatusChanged(UUID orderId, long number, UUID userId, OrderStatus status) {
}
