package az.kaizenshop.loyalty;

import az.kaizenshop.common.Money;
import az.kaizenshop.user.UserContact;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AdminLoyaltyDtos {

    private AdminLoyaltyDtos() {
    }

    public record RulesRequest(
            @NotNull Boolean active,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal earnPercent,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal maxSpendPercent,
            @NotNull @DecimalMin("0") @Digits(integer = 6, fraction = 2) BigDecimal minSpendTotal,
            @NotNull @DecimalMin("0") @Digits(integer = 4, fraction = 2) BigDecimal referrerBonus,
            @NotNull @DecimalMin("0") @Digits(integer = 4, fraction = 2) BigDecimal refereeBonus,
            @NotNull @Size(max = 4) List<@NotNull @Valid RankRequest> ranks) {
    }

    public record RankRequest(
            @NotNull Rank rank,
            @DecimalMin("0") @Digits(integer = 8, fraction = 2) BigDecimal threshold,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal extraPercent) {
    }

    public record AdjustmentRequest(
            @NotNull UUID requestId,
            @NotNull @Digits(integer = 6, fraction = 2) BigDecimal amount,
            @NotBlank @Size(max = 300) String note) {
    }

    public record AdminBonusAccount(
            UUID userId,
            String name,
            String phone,
            String email,
            BigDecimal balance,
            BigDecimal spentTotal,
            Rank rank,
            Instant updatedAt) {

        static AdminBonusAccount from(BonusAccount account, UserContact contact, LoyaltyRules rules) {
            return new AdminBonusAccount(
                    account.getUserId(),
                    contact == null ? null : contact.name(),
                    contact == null ? null : contact.phone(),
                    contact == null ? null : contact.email(),
                    Money.of(account.getBalance()),
                    Money.of(account.getSpentTotal()),
                    rules.rankFor(account.getSpentTotal()).rank(),
                    account.getUpdatedAt());
        }
    }

    public record AdminBonusEntry(
            UUID id,
            BonusKind kind,
            BigDecimal amount,
            BigDecimal balanceAfter,
            BigDecimal purchaseAmount,
            UUID reference,
            String note,
            String actorName,
            Instant createdAt) {

        static AdminBonusEntry from(BonusEntry entry, UserContact actor) {
            return new AdminBonusEntry(
                    entry.getId(),
                    entry.getKind(),
                    Money.of(entry.getAmount()),
                    Money.of(entry.getBalanceAfter()),
                    Money.of(entry.getPurchaseAmount()),
                    entry.getReference(),
                    entry.getNote(),
                    actor == null ? null : actor.name(),
                    entry.getCreatedAt());
        }
    }
}
