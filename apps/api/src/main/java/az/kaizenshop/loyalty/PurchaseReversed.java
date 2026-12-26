package az.kaizenshop.loyalty;

import java.util.UUID;

public record PurchaseReversed(UUID userId, UUID orderId) {
}
