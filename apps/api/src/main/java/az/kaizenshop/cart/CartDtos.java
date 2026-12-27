package az.kaizenshop.cart;

import az.kaizenshop.catalog.StockStatus;
import az.kaizenshop.common.Money;
import az.kaizenshop.promotion.CertificateOutcome;
import az.kaizenshop.promotion.PromoBasis;
import az.kaizenshop.promotion.PromoOutcome;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class CartDtos {

    private CartDtos() {
    }

    public record QuoteRequest(
            @NotNull @Size(max = 100) List<@NotNull @Valid QuoteItem> items,
            @Size(max = 40) String promoCode,
            @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal bonuses,
            @Size(max = 40) String certificateCode) {

        public Offers offers() {
            return new Offers(blankToNull(promoCode), bonuses, blankToNull(certificateCode));
        }

        private static String blankToNull(String value) {
            return value == null || value.isBlank() ? null : value;
        }
    }

    public record QuoteItem(@NotNull UUID variantId, @NotNull @Min(1) @Max(999) Integer quantity) {
    }

    public record Offers(String promoCode, BigDecimal bonuses, String certificateCode) {

        boolean hasCode() {
            return promoCode != null || certificateCode != null;
        }
    }

    public record QuoteLine(
            UUID variantId,
            UUID productId,
            String slug,
            String name,
            String variantName,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            BigDecimal discount,
            String campaign,
            UUID campaignId,
            int availableQuantity,
            StockStatus stockStatus) {
    }

    public record QuoteBonuses(BigDecimal balance, BigDecimal available, BigDecimal used) {
    }

    public record Quote(
            List<QuoteLine> lines,
            BigDecimal subtotal,
            BigDecimal campaignDiscount,
            PromoOutcome promo,
            QuoteBonuses bonuses,
            CertificateOutcome certificate,
            BigDecimal total,
            BigDecimal earns,
            String currency) {

        PromoBasis promoBasis() {
            BigDecimal regular = lines.stream()
                    .filter(line -> line.discount().signum() == 0)
                    .map(QuoteLine::lineTotal)
                    .reduce(Money.zero(), BigDecimal::add);
            return new PromoBasis(subtotal.subtract(campaignDiscount), regular);
        }

        BigDecimal promoDiscount() {
            return promo == null ? Money.zero() : promo.discount();
        }

        BigDecimal bonusesUsed() {
            return bonuses == null ? Money.zero() : bonuses.used();
        }

        BigDecimal certificateUsed() {
            return certificate == null ? Money.zero() : certificate.used();
        }

        BigDecimal discountedTotal() {
            return subtotal.subtract(campaignDiscount).subtract(promoDiscount());
        }

        public BigDecimal paid() {
            return discountedTotal().subtract(bonusesUsed());
        }
    }
}
