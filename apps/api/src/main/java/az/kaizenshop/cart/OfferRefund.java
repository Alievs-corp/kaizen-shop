package az.kaizenshop.cart;

import java.math.BigDecimal;

public record OfferRefund(BigDecimal bonuses, BigDecimal certificate, BigDecimal money) {
}
