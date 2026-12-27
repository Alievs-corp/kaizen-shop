package az.kaizenshop.promotion;

import az.kaizenshop.common.Money;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CertificateSaleDtos {

    private CertificateSaleDtos() {
    }

    public record CertificateOffer(List<BigDecimal> amounts, int validMonths, Instant expiresAt) {
    }

    public record SaleTerms(
            @NotNull @Size(max = 12) List<@NotNull @DecimalMin("1") @Digits(integer = 5, fraction = 2) BigDecimal>
                            amounts,
            @NotNull @Min(1) @Max(60) Integer validMonths) {

        static SaleTerms from(CertificateSaleRules rules) {
            return new SaleTerms(
                    rules.sortedAmounts().stream().map(Money::of).toList(), rules.getValidMonths());
        }
    }

    public record SaleSettings(List<BigDecimal> amounts, int validMonths, boolean ready) {
    }

    public record PurchaseRequest(
            @NotNull UUID requestId,
            @NotNull @DecimalMin("1") @Digits(integer = 5, fraction = 2) BigDecimal amount,
            @NotNull Integer validMonths) {
    }

    public record OwnCertificate(
            UUID id,
            PurchaseStatus status,
            BigDecimal amount,
            int validMonths,
            BigDecimal balance,
            String ending,
            Instant expiresAt,
            boolean active,
            Instant createdAt,
            Instant paidAt) {

        static OwnCertificate from(CertificatePurchase purchase, GiftCertificate certificate) {
            boolean issued = certificate != null;
            return new OwnCertificate(
                    purchase.getId(),
                    purchase.getStatus(),
                    Money.of(purchase.getAmount()),
                    purchase.getValidMonths(),
                    issued ? Money.of(certificate.getBalance()) : Money.zero(),
                    issued ? certificate.getEnding() : null,
                    issued ? certificate.getExpiresAt() : null,
                    issued && certificate.isActive(),
                    purchase.getCreatedAt(),
                    purchase.getPaidAt());
        }
    }

    public record CertificateCode(String code) {
    }

    public record CertificatesSold(long count, BigDecimal amount) {
    }
}
