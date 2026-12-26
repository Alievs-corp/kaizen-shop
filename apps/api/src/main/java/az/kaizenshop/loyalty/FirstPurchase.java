package az.kaizenshop.loyalty;

import java.util.UUID;

public record FirstPurchase(UUID userId, UUID orderId) {
}
