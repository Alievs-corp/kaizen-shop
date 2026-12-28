package az.kaizenshop.promotion;

import az.kaizenshop.common.LocalizedText;
import az.kaizenshop.common.Money;
import az.kaizenshop.user.UserContact;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;

public final class AdminPromotionDtos {

    private AdminPromotionDtos() {
    }

    public record NameRequest(
            @NotBlank @Size(max = 120) String az, @Size(max = 120) String ru, @Size(max = 120) String en) {

        LocalizedText toText() {
            return LocalizedText.of(az, ru, en);
        }
    }

    public record CampaignRequest(
            @NotNull @Valid NameRequest name,
            @NotNull DiscountType discountType,
            @NotNull @DecimalMin("0.01") @Digits(integer = 6, fraction = 2) BigDecimal discountValue,
            @NotNull CampaignScope scope,
            @NotNull @Size(max = 200) Set<@NotNull UUID> targetIds,
            @NotNull Instant startsAt,
            @NotNull Instant endsAt,
            @NotNull Boolean active) {
    }

    public record AdminCampaign(
            UUID id,
            LocalizedText name,
            DiscountType discountType,
            BigDecimal discountValue,
            CampaignScope scope,
            Set<UUID> targetIds,
            Instant startsAt,
            Instant endsAt,
            boolean active) {

        static AdminCampaign from(Campaign campaign) {
            return new AdminCampaign(
                    campaign.getId(),
                    campaign.getName(),
                    campaign.getDiscountType(),
                    Money.of(campaign.getDiscountValue()),
                    campaign.getScope(),
                    new TreeSet<>(campaign.getTargets()),
                    campaign.getStartsAt(),
                    campaign.getEndsAt(),
                    campaign.isActive());
        }
    }

    public record PromoCodeRequest(
            @NotNull @Pattern(regexp = OfferCodes.PATTERN) String code,
            @Size(max = 160) String note,
            UUID userId,
            @NotNull DiscountType discountType,
            @NotNull @DecimalMin("0.01") @Digits(integer = 6, fraction = 2) BigDecimal discountValue,
            @DecimalMin("0.01") @Digits(integer = 6, fraction = 2) BigDecimal maxDiscount,
            @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal minTotal,
            @NotNull Boolean withCampaigns,
            @NotNull Instant startsAt,
            Instant endsAt,
            @Min(1) @Max(1_000_000) Integer maxUses,
            @Min(1) @Max(1_000) Integer maxUsesPerUser,
            @NotNull Boolean active) {
    }

    public record AdminPromoCode(
            UUID id,
            String code,
            String note,
            UUID userId,
            UserContact customer,
            DiscountType discountType,
            BigDecimal discountValue,
            BigDecimal maxDiscount,
            BigDecimal minTotal,
            boolean withCampaigns,
            Instant startsAt,
            Instant endsAt,
            Integer maxUses,
            Integer maxUsesPerUser,
            int usedCount,
            boolean active,
            Instant createdAt) {

        static AdminPromoCode from(PromoCode code, UserContact customer) {
            return new AdminPromoCode(
                    code.getId(),
                    code.getCode(),
                    code.getNote(),
                    code.getUserId(),
                    customer,
                    code.getDiscountType(),
                    Money.of(code.getDiscountValue()),
                    Money.nullable(code.getMaxDiscount()),
                    Money.of(code.getMinTotal()),
                    code.isWithCampaigns(),
                    code.getStartsAt(),
                    code.getEndsAt(),
                    code.getMaxUses(),
                    code.getMaxUsesPerUser(),
                    code.getUsedCount(),
                    code.isActive(),
                    code.getCreatedAt());
        }
    }

    public record CertificateRequest(
            @NotNull UUID requestId,
            @NotNull @DecimalMin("0.01") @Digits(integer = 5, fraction = 2) BigDecimal amount,
            Instant expiresAt,
            @Size(max = 300) String note) {
    }

    public record CertificateStatusChange(@NotNull Boolean active) {
    }

    public record CertificateExpiryChange(Instant expiresAt) {
    }

    public record AdminCertificate(
            UUID id,
            String ending,
            BigDecimal amount,
            BigDecimal balance,
            Instant expiresAt,
            boolean active,
            String note,
            boolean purchased,
            Instant createdAt) {

        static AdminCertificate from(GiftCertificate certificate) {
            return new AdminCertificate(
                    certificate.getId(),
                    certificate.getEnding(),
                    Money.of(certificate.getAmount()),
                    Money.of(certificate.getBalance()),
                    certificate.getExpiresAt(),
                    certificate.isActive(),
                    certificate.getNote(),
                    certificate.isPurchased(),
                    certificate.getCreatedAt());
        }
    }

    public record IssuedCertificate(String code, AdminCertificate certificate) {
    }

    public record AdminCertificateEntry(
            BigDecimal amount, BigDecimal balanceAfter, UUID userId, UUID orderId, Instant createdAt) {

        static AdminCertificateEntry from(CertificateEntry entry) {
            return new AdminCertificateEntry(
                    Money.of(entry.getAmount()),
                    Money.of(entry.getBalanceAfter()),
                    entry.getUserId(),
                    entry.getOrderId(),
                    entry.getCreatedAt());
        }
    }
}
