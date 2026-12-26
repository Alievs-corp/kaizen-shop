package az.kaizenshop.loyalty;

import az.kaizenshop.common.ApiException;
import az.kaizenshop.common.Money;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
class BonusLedger {

    record Posting(
            BonusKind kind,
            BigDecimal amount,
            BigDecimal purchaseAmount,
            UUID reference,
            String key,
            String note,
            UUID actorId) {

        static Posting of(BonusKind kind, BigDecimal amount, UUID reference, String key) {
            return new Posting(kind, amount, Money.zero(), reference, key, null, null);
        }
    }

    private final BonusAccountRepository accounts;
    private final BonusEntryRepository entries;
    private final OrderOutcomeRepository outcomes;
    private final EntityManager entityManager;
    private final Clock clock;

    BonusLedger(
            BonusAccountRepository accounts,
            BonusEntryRepository entries,
            OrderOutcomeRepository outcomes,
            EntityManager entityManager,
            Clock clock) {
        this.accounts = accounts;
        this.entries = entries;
        this.outcomes = outcomes;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    void close(UUID orderId, OrderOutcome.Kind kind) {
        outcomes.insertIfAbsent(UUID.randomUUID(), orderId, kind.name(), Instant.now(clock));
        OrderOutcome.Kind closed = outcomes.findByOrderId(orderId).map(OrderOutcome::getKind).orElse(null);
        if (closed != kind) {
            throw ApiException.conflict("This order was already completed or released");
        }
    }

    BonusAccount lock(UUID userId) {
        accounts.insertIfAbsent(UUID.randomUUID(), userId, Instant.now(clock));
        BonusAccount account =
                accounts.lockByUserId(userId).orElseThrow(() -> ApiException.conflict("Conflicting update"));
        entityManager.refresh(account);
        return account;
    }

    BonusEntry post(BonusAccount account, Posting posting) {
        account.setBalance(account.getBalance().add(posting.amount()));
        account.setSpentTotal(account.getSpentTotal().add(posting.purchaseAmount()));
        accounts.saveAndFlush(account);
        BonusEntry entry = new BonusEntry();
        entry.setUserId(account.getUserId());
        entry.setKind(posting.kind());
        entry.setAmount(Money.of(posting.amount()));
        entry.setBalanceAfter(Money.of(account.getBalance()));
        entry.setPurchaseAmount(Money.of(posting.purchaseAmount()));
        entry.setReference(posting.reference());
        entry.setKey(posting.key());
        entry.setNote(posting.note());
        entry.setActorId(posting.actorId());
        return entries.saveAndFlush(entry);
    }
}
