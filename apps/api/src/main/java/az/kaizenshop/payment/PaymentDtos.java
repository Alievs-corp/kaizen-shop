package az.kaizenshop.payment;

import az.kaizenshop.common.Money;
import az.kaizenshop.promotion.PurchaseStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    public record PaymentPage(String url) {
    }

    public record PaymentOrder(UUID orderId, UUID certificateId) {

        static PaymentOrder from(Payment payment) {
            return new PaymentOrder(payment.getOrderId(), payment.getPurchaseId());
        }
    }

    public record CertificateRefundRequest(@NotNull UUID requestId, @NotBlank @Size(max = 500) String reason) {
    }

    public record AdminPurchase(
            PurchaseStatus status,
            UUID buyerId,
            String buyerName,
            String buyerPhone,
            String buyerEmail,
            Instant paidAt,
            Instant refundableUntil,
            boolean refundable,
            List<AdminRefund> refunds) {
    }

    public record RefundRequest(
            @NotNull UUID requestId,
            @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal goods,
            @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal delivery,
            @Size(max = 200) List<@NotNull @Valid RefundItem> items,
            @NotBlank @Size(max = 500) String reason) {

        public RefundRequest {
            items = items == null ? List.of() : items;
        }
    }

    public record RefundItem(
            @NotNull UUID lineId,
            @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount) {
    }

    public record RefundableItem(UUID lineId, String name, String variantName, BigDecimal left) {
    }

    public record AdminPayment(
            UUID id, PaymentStatus status, BigDecimal amount, String reference, Instant createdAt, Instant paidAt) {

        static AdminPayment from(Payment payment) {
            return new AdminPayment(
                    payment.getId(),
                    payment.getStatus(),
                    Money.of(payment.getAmount()),
                    payment.getReference(),
                    payment.getCreatedAt(),
                    payment.getPaidAt());
        }
    }

    public record AdminRefund(
            UUID id,
            UUID requestId,
            UUID paymentId,
            RefundKind kind,
            RefundStatus status,
            BigDecimal goods,
            BigDecimal delivery,
            BigDecimal money,
            BigDecimal bonuses,
            BigDecimal certificate,
            String reason,
            String problem,
            UUID actorId,
            String actorName,
            Instant createdAt) {

        static AdminRefund from(PaymentRefund refund, String actorName) {
            return new AdminRefund(
                    refund.getId(),
                    refund.getRequestId(),
                    refund.getPaymentId(),
                    refund.getKind(),
                    refund.getStatus(),
                    Money.of(refund.getGoods()),
                    Money.of(refund.getDelivery()),
                    Money.of(refund.getMoney()),
                    Money.of(refund.getBonuses()),
                    Money.of(refund.getCertificate()),
                    refund.getReason(),
                    refund.getProblem(),
                    refund.getActorId(),
                    actorName,
                    refund.getCreatedAt());
        }
    }

    public record Refundable(boolean open, BigDecimal goods, BigDecimal delivery, Instant until, List<RefundableItem> items) {
    }

    public record OrderPayments(List<AdminPayment> payments, List<AdminRefund> refunds, Refundable refundable) {
    }
}
