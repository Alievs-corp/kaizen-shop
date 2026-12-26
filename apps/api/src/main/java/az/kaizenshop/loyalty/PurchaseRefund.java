package az.kaizenshop.loyalty;

import java.math.BigDecimal;

public record PurchaseRefund(
        BigDecimal bonuses, BigDecimal paid, BigDecimal refundedTotal, BigDecimal paidTotal, boolean repeated) {
}
