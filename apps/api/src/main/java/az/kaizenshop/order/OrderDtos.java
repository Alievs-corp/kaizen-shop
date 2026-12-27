package az.kaizenshop.order;

import az.kaizenshop.cart.CartDtos.Offers;
import az.kaizenshop.cart.CartDtos.Quote;
import az.kaizenshop.cart.CartDtos.QuoteItem;
import az.kaizenshop.cart.CartDtos.QuoteRequest;
import az.kaizenshop.common.Money;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class OrderDtos {

    private OrderDtos() {
    }

    public record PlaceOrder(
            @NotNull UUID requestId,
            @NotEmpty @Size(max = 100) List<@NotNull @Valid QuoteItem> items,
            @Size(max = 40) String promoCode,
            @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal bonuses,
            @Size(max = 40) String certificateCode,
            @NotBlank @Size(max = 120) String contactName,
            @NotBlank @Size(max = 30) String contactPhone,
            @NotNull Fulfilment fulfilment,
            UUID branchId,
            @Valid DeliveryTarget delivery,
            @NotNull @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal expectedTotal) {

        Offers offers() {
            return new QuoteRequest(items, promoCode, bonuses, certificateCode).offers();
        }
    }

    public record PreviewRequest(@NotNull @Valid QuoteRequest cart, UUID zoneId) {
    }

    public record OrderPreview(Quote quote, BigDecimal deliveryFee, BigDecimal total) {
    }

    public record DeliveryTarget(
            @NotNull UUID zoneId,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Size(max = 250) String line,
            @Size(max = 250) String note) {
    }

    public record OrderItem(
            UUID id,
            UUID variantId,
            UUID productId,
            String slug,
            String name,
            String variantName,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            BigDecimal discount) {

        static OrderItem from(OrderLine line) {
            return new OrderItem(
                    line.getId(),
                    line.getVariantId(),
                    line.getProductId(),
                    line.getSlug(),
                    line.getProductName().current(),
                    line.getVariantName().current(),
                    line.getImageUrl(),
                    Money.of(line.getUnitPrice()),
                    line.getQuantity(),
                    Money.of(line.getLineTotal()),
                    Money.of(line.getCampaignDiscount()));
        }
    }

    public record OrderStep(OrderStatus status, Instant at) {
    }

    public record OrderBranch(UUID id, String name, String address) {

        static OrderBranch from(Order order) {
            return order.getBranchId() == null
                    ? null
                    : new OrderBranch(order.getBranchId(), order.getBranchName(), order.getBranchAddress());
        }
    }

    public record OrderAddress(String zone, String city, String line, String note) {

        static OrderAddress from(Order order) {
            return order.getZoneId() == null
                    ? null
                    : new OrderAddress(
                            order.getZoneName().current(),
                            order.getDeliveryCity(),
                            order.getDeliveryLine(),
                            order.getDeliveryNote());
        }
    }

    public record OrderRow(
            UUID id,
            long number,
            OrderStatus status,
            Fulfilment fulfilment,
            BigDecimal total,
            int itemCount,
            List<String> images,
            Instant createdAt) {

        private static final int MAX_IMAGES = 4;

        static OrderRow from(Order order, List<OrderLine> lines) {
            return new OrderRow(
                    order.getId(),
                    order.getNumber(),
                    order.getStatus(),
                    order.getFulfilment(),
                    Money.of(order.getTotal()),
                    order.getItemCount(),
                    lines.stream()
                            .map(OrderLine::getImageUrl)
                            .filter(url -> url != null)
                            .limit(MAX_IMAGES)
                            .toList(),
                    order.getCreatedAt());
        }
    }

    public record OrderDetail(
            UUID id,
            long number,
            OrderStatus status,
            Fulfilment fulfilment,
            String contactName,
            String contactPhone,
            OrderBranch branch,
            OrderAddress delivery,
            List<OrderItem> items,
            BigDecimal subtotal,
            BigDecimal campaignDiscount,
            String promoCode,
            BigDecimal promoDiscount,
            BigDecimal bonusesUsed,
            BigDecimal certificateUsed,
            BigDecimal deliveryFee,
            BigDecimal total,
            String currency,
            Instant reservedUntil,
            Instant paidAt,
            Instant createdAt,
            List<OrderStep> history) {

        static OrderDetail from(Order order, List<OrderEvent> events) {
            return new OrderDetail(
                    order.getId(),
                    order.getNumber(),
                    order.getStatus(),
                    order.getFulfilment(),
                    order.getContactName(),
                    order.getContactPhone(),
                    OrderBranch.from(order),
                    OrderAddress.from(order),
                    order.getLines().stream().map(OrderItem::from).toList(),
                    Money.of(order.getSubtotal()),
                    Money.of(order.getCampaignDiscount()),
                    order.getPromoCode(),
                    Money.of(order.getPromoDiscount()),
                    Money.of(order.getBonusesUsed()),
                    Money.of(order.getCertificateUsed()),
                    Money.of(order.getDeliveryFee()),
                    Money.of(order.getTotal()),
                    Money.CURRENCY,
                    order.getStatus() == OrderStatus.PENDING_PAYMENT ? order.getReservedUntil() : null,
                    order.getPaidAt(),
                    order.getCreatedAt(),
                    events.stream()
                            .map(event -> new OrderStep(event.getStatus(), event.getCreatedAt()))
                            .toList());
        }
    }
}
