package az.kaizenshop.seller;

import az.kaizenshop.common.Money;
import az.kaizenshop.seller.SellerSaleRepository.ProductTurnover;
import az.kaizenshop.seller.SellerSaleRepository.Turnover;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class SellerAccountDtos {

    private SellerAccountDtos() {
    }

    public record SellerAccount(
            BigDecimal goods,
            BigDecimal commission,
            BigDecimal earned,
            BigDecimal pending,
            BigDecimal available,
            BigDecimal paidOut) {
    }

    public record PayoutRequest(
            @NotNull UUID requestId,
            @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotBlank @Size(max = 300) String note) {
    }

    public record SellerStatement(
            UUID id,
            SellerEntryKind kind,
            BigDecimal amount,
            BigDecimal goods,
            BigDecimal commission,
            Long orderNumber,
            String note,
            boolean cancelled,
            Instant createdAt) {

        static SellerStatement from(SellerEntry entry, boolean cancelled) {
            return new SellerStatement(
                    entry.getId(),
                    entry.getKind(),
                    Money.of(entry.getAmount()),
                    Money.of(entry.getGoods()),
                    Money.of(entry.getCommission()),
                    entry.getOrderNumber(),
                    entry.getNote(),
                    cancelled,
                    entry.getCreatedAt());
        }
    }

    public record ProductSales(UUID productId, String name, long items, BigDecimal goods, BigDecimal returned) {

        static ProductSales from(ProductTurnover product) {
            return new ProductSales(
                    product.productId(),
                    product.name(),
                    product.items(),
                    Money.of(product.goods()),
                    Money.of(product.returnedGoods()));
        }
    }

    public record SellerStatistics(
            LocalDate from,
            LocalDate to,
            long orders,
            long items,
            BigDecimal goods,
            BigDecimal returned,
            BigDecimal commission,
            BigDecimal earned,
            List<ProductSales> products) {

        static SellerStatistics from(LocalDate from, LocalDate to, Turnover turnover, List<ProductSales> products) {
            BigDecimal commission = turnover.commission().subtract(turnover.returnedCommission());
            return new SellerStatistics(
                    from,
                    to,
                    turnover.orders(),
                    turnover.items(),
                    Money.of(turnover.goods()),
                    Money.of(turnover.returnedGoods()),
                    Money.of(commission),
                    Money.of(turnover.goods().subtract(turnover.returnedGoods()).subtract(commission)),
                    products);
        }
    }
}
