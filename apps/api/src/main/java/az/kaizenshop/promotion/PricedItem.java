package az.kaizenshop.promotion;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

public record PricedItem(
        UUID variantId, UUID productId, Set<UUID> categoryIds, UUID franchiseId, BigDecimal unitPrice, int quantity) {
}
