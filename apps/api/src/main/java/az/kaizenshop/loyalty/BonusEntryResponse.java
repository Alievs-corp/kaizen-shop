package az.kaizenshop.loyalty;

import az.kaizenshop.common.Money;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record BonusEntryResponse(
        UUID id, BonusKind kind, BigDecimal amount, BigDecimal balanceAfter, UUID reference, Instant createdAt) {

    static BonusEntryResponse from(BonusEntry entry) {
        return new BonusEntryResponse(
                entry.getId(),
                entry.getKind(),
                Money.of(entry.getAmount()),
                Money.of(entry.getBalanceAfter()),
                entry.getReference(),
                entry.getCreatedAt());
    }
}
